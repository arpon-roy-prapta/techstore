"use client";

// The messages page, shared by customers (/messages), sellers
// (/seller/messages) and admins (/admin/messages).
//
// Desktop: conversation list on the left, open chat on the right.
// Phone:   the list OR the chat fills the screen (?c=<id> opens a chat).
import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { MessagesSquare } from "lucide-react";
import { useChat } from "@/context/ChatContext";
import { api, ApiError } from "@/lib/api";
import type { Conversation } from "@/lib/chat";
import { Alert, Spinner } from "@/components/ui";
import ConversationList from "./ConversationList";
import ChatWindow from "./ChatWindow";

type Props = {
  basePath: string;
  title: string;
};

export default function ChatInbox({ basePath, title }: Props) {
  const { socket } = useChat();
  const selectedId = useSearchParams().get("c");
  const [conversations, setConversations] = useState<Conversation[] | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    api<{ conversations: Conversation[] }>("/chat/conversations")
      .then((data) => {
        setConversations(data.conversations);
        setError("");
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : "Could not load your messages."));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // New messages and read receipts change the order, previews and unread badges
  useEffect(() => {
    if (!socket) return;
    socket.on("message:new", load);
    socket.on("conversation:read", load);
    return () => {
      socket.off("message:new", load);
      socket.off("conversation:read", load);
    };
  }, [socket, load]);

  return (
    <div className="flex h-[calc(100dvh-13rem)] min-h-[420px] flex-col md:h-[calc(100dvh-10rem)]">
      <h1 className={`mb-3 text-2xl font-bold text-zinc-900 ${selectedId ? "hidden md:block" : ""}`}>{title}</h1>

      <div className="flex min-h-0 flex-1 overflow-hidden rounded-2xl border border-zinc-200 bg-white">
        {/* Conversation list (hidden on phones while a chat is open) */}
        <aside
          className={`${selectedId ? "hidden md:flex" : "flex"} w-full flex-col overflow-y-auto border-zinc-200 md:w-80 md:shrink-0 md:border-r`}
        >
          {error && (
            <div className="p-4">
              <Alert type="error">{error}</Alert>
            </div>
          )}
          {!conversations && !error && (
            <div className="flex justify-center py-16">
              <Spinner />
            </div>
          )}
          {conversations && <ConversationList conversations={conversations} selectedId={selectedId} basePath={basePath} />}
        </aside>

        {/* Open chat */}
        <section className={`${selectedId ? "flex" : "hidden md:flex"} min-w-0 flex-1 flex-col`}>
          {selectedId ? (
            // key: a fresh chat window for each conversation
            <ChatWindow key={selectedId} conversationId={selectedId} backHref={basePath} />
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center text-zinc-500">
              <MessagesSquare className="h-10 w-10 text-zinc-300" />
              <p className="text-sm">Choose a conversation to read and reply.</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
