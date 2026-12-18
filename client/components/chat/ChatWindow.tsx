"use client";

// One open conversation: header, the attached product/order, the messages,
// the typing indicator and the message box.
//
// Live updates come from the shared socket (ChatContext):
//   message:new        -> add the message (and mark it read, since the chat is open)
//   conversation:read  -> the other side read my messages: show "Seen"
//   typing             -> show "... is typing" for 3 seconds
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Send } from "lucide-react";
import { useChat } from "@/context/ChatContext";
import { api, ApiError } from "@/lib/api";
import { clockTime, isMine, type ChatMessage, type ChatSide, type Conversation } from "@/lib/chat";
import { Alert, Spinner } from "@/components/ui";
import AttachmentCard from "./AttachmentCard";

const TYPING_SHOW_MS = 3000; // hide "typing" after 3 s without a new key press
const TYPING_SEND_MS = 2000; // tell the server at most once every 2 s

type Props = { conversationId: string; backHref: string };

// Adds a message unless we already have it (we get our own messages twice:
// once from the API answer and once from the socket)
function addMessage(list: ChatMessage[], message: ChatMessage) {
  return list.some((m) => m.id === message.id) ? list : [...list, message];
}

// "Today", "Yesterday" or "12 Dec 2026", shown between days
function dayLabel(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date(Date.now() - 86_400_000);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export default function ChatWindow({ conversationId, backHref }: Props) {
  const { socket } = useChat();
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [error, setError] = useState("");
  const [typing, setTyping] = useState(false);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");

  const side: ChatSide | undefined = conversation?.side;
  const scrollRef = useRef<HTMLDivElement>(null);
  const scrollMode = useRef<"bottom" | "keep" | null>("bottom"); // what to do after the list changes
  const heightBefore = useRef(0);
  const lastTypingSent = useRef(0);

  const markRead = useCallback(() => {
    api(`/chat/conversations/${conversationId}/read`, { method: "POST" }).catch(() => undefined);
  }, [conversationId]);

  // Load the conversation and its newest messages
  const loadLatest = useCallback(async () => {
    try {
      const [c, m] = await Promise.all([
        api<{ conversation: Conversation }>(`/chat/conversations/${conversationId}`),
        api<{ messages: ChatMessage[]; hasMore: boolean }>(`/chat/conversations/${conversationId}/messages`),
      ]);
      setConversation(c.conversation);
      setMessages(m.messages);
      setHasMore(m.hasMore);
      setError("");
      scrollMode.current = "bottom";
      if (c.conversation.unread > 0) markRead();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not load this conversation.");
    }
  }, [conversationId, markRead]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loading data when the chat opens
    loadLatest();
  }, [loadLatest]);

  // Live events for this conversation
  useEffect(() => {
    if (!socket || !side) return;
    let typingTimer: ReturnType<typeof setTimeout> | undefined;

    function onNew({ conversationId: id, message }: { conversationId: string; message: ChatMessage }) {
      if (id !== conversationId) return;
      scrollMode.current = "bottom";
      setMessages((list) => addMessage(list, message));
      if (!isMine(message, side!)) {
        setTyping(false); // they finished typing
        markRead(); // the chat is open, so it's read straight away
      }
    }
    function onRead({ conversationId: id, side: readerSide, readAt }: { conversationId: string; side: ChatSide; readAt: string }) {
      if (id !== conversationId || readerSide === side) return;
      // The other side read my messages -> "Seen"
      setMessages((list) => list.map((m) => (isMine(m, side!) && !m.readAt ? { ...m, readAt } : m)));
    }
    function onTyping({ conversationId: id }: { conversationId: string }) {
      if (id !== conversationId) return;
      setTyping(true);
      clearTimeout(typingTimer);
      typingTimer = setTimeout(() => setTyping(false), TYPING_SHOW_MS);
    }

    socket.on("message:new", onNew);
    socket.on("conversation:read", onRead);
    socket.on("typing", onTyping);
    socket.io.on("reconnect", loadLatest); // catch up on anything missed while offline
    return () => {
      clearTimeout(typingTimer);
      socket.off("message:new", onNew);
      socket.off("conversation:read", onRead);
      socket.off("typing", onTyping);
      socket.io.off("reconnect", loadLatest);
    };
  }, [socket, side, conversationId, markRead, loadLatest]);

  // Keep the scroll position sensible whenever the messages change
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    if (scrollMode.current === "bottom") el.scrollTop = el.scrollHeight;
    // after loading older messages, stay on the message you were reading
    if (scrollMode.current === "keep") el.scrollTop = el.scrollHeight - heightBefore.current;
    scrollMode.current = null;
  }, [messages, typing]);

  async function loadOlder() {
    if (!messages[0]) return;
    setLoadingOlder(true);
    try {
      const before = encodeURIComponent(messages[0].createdAt);
      const older = await api<{ messages: ChatMessage[]; hasMore: boolean }>(
        `/chat/conversations/${conversationId}/messages?before=${before}`,
      );
      heightBefore.current = scrollRef.current?.scrollHeight ?? 0;
      scrollMode.current = "keep";
      setMessages((list) => [...older.messages, ...list]);
      setHasMore(older.hasMore);
    } catch {
      // the button stays, so the user can simply try again
    } finally {
      setLoadingOlder(false);
    }
  }

  function onDraftChange(value: string) {
    setDraft(value);
    // Tell the other side we're typing (not on every key press)
    if (socket && value.trim() && Date.now() - lastTypingSent.current > TYPING_SEND_MS) {
      lastTypingSent.current = Date.now();
      socket.emit("typing", { conversationId });
    }
  }

  async function send(e?: React.FormEvent) {
    e?.preventDefault();
    const body = draft.trim();
    if (!body || sending) return;
    setSending(true);
    setSendError("");
    try {
      const { message } = await api<{ message: ChatMessage }>(`/chat/conversations/${conversationId}/messages`, {
        method: "POST",
        body: { body },
      });
      scrollMode.current = "bottom";
      setMessages((list) => addMessage(list, message));
      setDraft("");
      lastTypingSent.current = 0;
    } catch (err) {
      setSendError(err instanceof ApiError ? err.message : "Could not send the message.");
    } finally {
      setSending(false);
    }
  }

  // Enter sends, Shift+Enter starts a new line
  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send();
    }
  }

  if (error) {
    return (
      <div className="p-6">
        <Alert type="error">{error}</Alert>
        <Link href={backHref} className="mt-4 inline-block text-sm font-medium text-blue-600">
          Back to messages
        </Link>
      </div>
    );
  }
  if (!conversation || !side) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <Spinner />
      </div>
    );
  }

  // My newest message that the other side has read gets the "Seen" label
  const lastSeenId = [...messages].reverse().find((m) => isMine(m, side) && m.readAt)?.id;
  const subtitle =
    conversation.kind === "product"
      ? side === "customer"
        ? "Seller"
        : "Customer"
      : side === "customer"
        ? "Customer support"
        : `Customer${conversation.assignedTo ? ` · answered by ${conversation.assignedTo}` : " · not answered yet"}`;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-zinc-200 px-4 py-3">
        <Link href={backHref} aria-label="Back to conversations" className="-ml-1 rounded-lg p-1 text-zinc-600 hover:bg-zinc-100 md:hidden">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-600 text-sm font-bold text-white">
          {conversation.otherName.charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0">
          <p className="truncate font-semibold text-zinc-900">{conversation.otherName}</p>
          <p className="truncate text-xs text-zinc-500">{typing ? <span className="text-blue-600">typing…</span> : subtitle}</p>
        </div>
      </div>

      {/* The product or order this chat is about */}
      <div className="border-b border-zinc-200 bg-zinc-50 px-4 py-2.5">
        <AttachmentCard conversation={conversation} />
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="min-h-0 flex-1 space-y-1 overflow-y-auto px-4 py-4" aria-live="polite">
        {hasMore && (
          <div className="pb-2 text-center">
            <button
              onClick={loadOlder}
              disabled={loadingOlder}
              className="rounded-full border border-zinc-200 px-3 py-1 text-xs font-medium text-zinc-600 hover:bg-zinc-50 disabled:opacity-50"
            >
              {loadingOlder ? "Loading…" : "Load older messages"}
            </button>
          </div>
        )}
        {messages.length === 0 && (
          <p className="py-10 text-center text-sm text-zinc-500">
            Say hello! Your message goes to {conversation.otherName}.
          </p>
        )}

        {messages.map((m, i) => {
          const mine = isMine(m, side);
          const newDay = i === 0 || dayLabel(messages[i - 1].createdAt) !== dayLabel(m.createdAt);
          return (
            <div key={m.id}>
              {newDay && (
                <p className="py-2 text-center text-xs font-medium text-zinc-400">{dayLabel(m.createdAt)}</p>
              )}
              <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                <div className="max-w-[80%] sm:max-w-[70%]">
                  {/* In support chats, staff see which admin wrote each reply */}
                  {conversation.kind === "order" && side === "staff" && mine && (
                    <p className="mb-0.5 text-right text-[11px] text-zinc-400">{m.senderName}</p>
                  )}
                  <div
                    className={`whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-sm ${
                      mine ? "rounded-br-md bg-blue-600 text-white" : "rounded-bl-md bg-zinc-100 text-zinc-900"
                    }`}
                  >
                    {m.body}
                  </div>
                  <p className={`mt-0.5 text-[11px] text-zinc-400 ${mine ? "text-right" : ""}`}>
                    {clockTime(m.createdAt)}
                    {m.id === lastSeenId && <span className="font-medium text-blue-600"> · Seen</span>}
                  </p>
                </div>
              </div>
            </div>
          );
        })}

        {typing && (
          <div className="flex items-center gap-2 pt-1 text-xs text-zinc-500">
            <span className="flex gap-0.5 rounded-2xl bg-zinc-100 px-3 py-2.5" aria-hidden>
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-zinc-400" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-zinc-400 [animation-delay:150ms]" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-zinc-400 [animation-delay:300ms]" />
            </span>
            {conversation.otherName} is typing…
          </div>
        )}
      </div>

      {/* Message box */}
      <form onSubmit={send} className="border-t border-zinc-200 p-3">
        {sendError && (
          <div className="mb-2">
            <Alert type="error">{sendError}</Alert>
          </div>
        )}
        <div className="flex items-end gap-2">
          <label htmlFor="chat-message" className="sr-only">
            Message
          </label>
          <textarea
            id="chat-message"
            value={draft}
            onChange={(e) => onDraftChange(e.target.value)}
            onKeyDown={onKeyDown}
            rows={1}
            maxLength={2000}
            placeholder="Write a message…"
            className="max-h-32 min-h-10 flex-1 resize-none rounded-xl border border-zinc-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
          <button
            type="submit"
            disabled={!draft.trim() || sending}
            aria-label="Send message"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
