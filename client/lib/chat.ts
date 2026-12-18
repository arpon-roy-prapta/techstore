// Types and small helpers for chat (messaging).
import type { OrderStatus, Role } from "./types";

// Which side of a conversation the viewer is on (see server chat.service.ts)
export type ChatSide = "customer" | "staff";

export type Conversation = {
  id: string;
  kind: "product" | "order"; // "Ask the seller" or "Get help"
  side: ChatSide;
  otherName: string; // who you are talking to
  assignedTo: string | null; // support chats: the admin who answered first
  product: { id: string; title: string; slug: string; price: number; image: string | null } | null;
  order: { id: string; orderNumber: string; status: OrderStatus; total: number; createdAt: string } | null;
  lastMessage: { body: string; mine: boolean } | null;
  lastMessageAt: string;
  unread: number;
};

export type ChatMessage = {
  id: string;
  body: string;
  senderId: string;
  senderName: string;
  fromCustomer: boolean; // written by the customer side?
  readAt: string | null;
  createdAt: string;
};

// The messages page for each role
export function messagesHref(role: Role): string {
  if (role === "ADMIN") return "/admin/messages";
  if (role === "SELLER") return "/seller/messages";
  return "/messages";
}

// Did the viewer's side write this message? (mine = right-hand bubble)
export function isMine(message: ChatMessage, side: ChatSide): boolean {
  return side === "customer" ? message.fromCustomer : !message.fromCustomer;
}

// "just now", "5 min", "3 h", "Yesterday", "12 Dec"
export function chatTime(iso: string): string {
  const date = new Date(iso);
  const minutes = Math.floor((Date.now() - date.getTime()) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min`;
  if (minutes < 24 * 60 && date.getDate() === new Date().getDate()) return `${Math.floor(minutes / 60)} h`;
  if (minutes < 48 * 60) return "Yesterday";
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

// "14:05" for the time under a message bubble
export function clockTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}
