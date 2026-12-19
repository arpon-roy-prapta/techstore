"use client";

// The live chat connection, shared by the whole website.
//
//   const { socket, unread, refreshUnread } = useChat();
//
// When someone logs in, we open ONE Socket.io connection to the API and keep
// it open while they browse. The navbar badge (unread) is refreshed whenever
// the server says a message arrived or was read.
import { createContext, useCallback, useContext, useEffect, useState } from "react";
// Only the TYPE is imported here. The socket.io library itself is loaded
// on demand (see the effect below), so visitors who are not logged in never
// download it and every page's JavaScript bundle stays smaller.
import type { Socket } from "socket.io-client";
import { useAuth } from "./AuthContext";
import { api } from "@/lib/api";

// Where the Socket.io server runs. Next.js can't forward live (WebSocket)
// connections, so the browser connects to the API directly.
const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL ?? "http://localhost:5000";

type ChatContextValue = {
  socket: Socket | null; // null when logged out or not connected yet
  unread: number;
  refreshUnread: () => void;
};

const ChatContext = createContext<ChatContextValue>({ socket: null, unread: 0, refreshUnread: () => {} });

export function ChatProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id;
  const [socket, setSocket] = useState<Socket | null>(null);
  const [unread, setUnread] = useState(0);

  const refreshUnread = useCallback(() => {
    api<{ count: number }>("/chat/unread-count")
      .then(({ count }) => setUnread(count))
      .catch(() => undefined); // the badge is not important enough to show an error
  }, []);

  // Open the connection when someone logs in; close it when they log out
  useEffect(() => {
    if (!userId) return;

    let s: Socket | null = null;
    let cancelled = false; // the user logged out before the library finished loading

    // Download the socket.io library only now, when someone is logged in
    import("socket.io-client").then(({ io }) => {
      if (cancelled) return;
      s = io(SOCKET_URL, {
        withCredentials: true, // send the login cookie (works on localhost)
        // ...and a short-lived ticket, for when the cookie can't reach the API (production).
        // This runs again on every reconnect, so the ticket is always fresh.
        auth: (cb) => {
          api<{ ticket: string }>("/chat/socket-ticket")
            .then(({ ticket }) => cb({ ticket }))
            .catch(() => cb({}));
        },
      });

      // Anything that may change the unread total -> ask the API for the new number
      s.on("connect", refreshUnread);
      s.on("message:new", refreshUnread);
      s.on("conversation:read", refreshUnread);

      setSocket(s);
    });

    return () => {
      cancelled = true;
      s?.disconnect();
      setSocket(null);
      setUnread(0);
    };
  }, [userId, refreshUnread]);

  return <ChatContext.Provider value={{ socket, unread, refreshUnread }}>{children}</ChatContext.Provider>;
}

export function useChat() {
  return useContext(ChatContext);
}
