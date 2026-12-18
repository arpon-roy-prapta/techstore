// The left-hand list of the messages page: one row per conversation with
// the other person's name, what it is about, the last message and its time.
import Link from "next/link";
import { chatTime, type Conversation } from "@/lib/chat";

type Props = {
  conversations: Conversation[];
  selectedId: string | null;
  basePath: string; // e.g. "/messages"; a row links to basePath?c=<id>
};

export default function ConversationList({ conversations, selectedId, basePath }: Props) {
  if (conversations.length === 0) {
    return (
      <p className="px-5 py-10 text-center text-sm text-zinc-500">
        No messages yet. Use &ldquo;Ask the seller&rdquo; on a product, or &ldquo;Get help&rdquo; on an order.
      </p>
    );
  }

  return (
    <ul className="divide-y divide-zinc-100">
      {conversations.map((c) => {
        const about = c.product?.title ?? (c.order ? `Order ${c.order.orderNumber}` : "");
        const unread = c.unread > 0;
        return (
          <li key={c.id}>
            <Link
              href={`${basePath}?c=${c.id}`}
              aria-current={c.id === selectedId ? "true" : undefined}
              className={`flex gap-3 px-4 py-3 transition ${c.id === selectedId ? "bg-blue-50" : "hover:bg-zinc-50"}`}
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-600 text-sm font-bold text-white">
                {c.otherName.charAt(0).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-2">
                  <p className={`flex-1 truncate text-sm ${unread ? "font-bold text-zinc-900" : "font-medium text-zinc-800"}`}>
                    {c.otherName}
                  </p>
                  <span className="shrink-0 text-xs text-zinc-400">{chatTime(c.lastMessageAt)}</span>
                </div>
                <p className="truncate text-xs text-blue-600">{about}</p>
                <div className="flex items-center gap-2">
                  <p className={`flex-1 truncate text-sm ${unread ? "font-semibold text-zinc-900" : "text-zinc-500"}`}>
                    {c.lastMessage ? `${c.lastMessage.mine ? "You: " : ""}${c.lastMessage.body}` : "No messages yet"}
                  </p>
                  {unread && (
                    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-600 px-1.5 text-[11px] font-bold text-white">
                      {c.unread > 99 ? "99+" : c.unread}
                    </span>
                  )}
                </div>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
