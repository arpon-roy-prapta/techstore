// Chat (messaging) between customers and sellers, and customers and support.
//
// Two kinds of conversation, both stored in the `conversations` table:
//   - Product question: customer  <->  the product's seller
//       isSupport = false, supportUserId = the seller's user id, productId set
//   - Order help:       customer  <->  TechStore support (any admin)
//       isSupport = true, supportUserId = the first admin who replied, orderId set
//
// Every conversation has two SIDES: the "customer" side and the "staff" side
// (the seller, or the admins). Who may see a conversation, which messages are
// "unread", and who is told about a new message all follow from these sides.
import type { Prisma } from "../generated/prisma/client.js";
import type { Role } from "../generated/prisma/enums.js";
import { prisma } from "../utils/prisma.js";
import { AppError } from "../utils/AppError.js";

export type Viewer = { id: string; role: Role };
export type Side = "customer" | "staff";

// How many messages one page of chat history holds
const PAGE_SIZE = 30;

// The fields we need to decide who may see a conversation
type ConversationAccess = { id: string; customerId: string; supportUserId: string | null; isSupport: boolean };

// Which side of this conversation the viewer is on, or null if they may not see it
export function sideOf(viewer: Viewer, conv: ConversationAccess): Side | null {
  if (conv.customerId === viewer.id) return "customer";
  if (!conv.isSupport && conv.supportUserId === viewer.id) return "staff"; // the seller
  if (conv.isSupport && viewer.role === "ADMIN") return "staff"; // any admin can help
  return null;
}

// The socket.io rooms of everyone in a conversation (see sockets/index.ts).
// The customer's private room, plus the seller's room or the shared admins room.
export function roomsFor(conv: ConversationAccess): string[] {
  const staffRoom = conv.isSupport ? "admins" : `user:${conv.supportUserId}`;
  return [`user:${conv.customerId}`, staffRoom];
}

// Loads a conversation the viewer may see, or throws 404
// (404, not 403, so other people's conversation ids aren't revealed).
export async function findConversation(viewer: Viewer, id: string) {
  const conv = await prisma.conversation.findUnique({
    where: { id },
    select: { id: true, customerId: true, supportUserId: true, isSupport: true },
  });
  const side = conv ? sideOf(viewer, conv) : null;
  if (!conv || !side) throw new AppError(404, "Conversation not found.");
  return { conv, side };
}

// ---------------------------------------------------------------------
// Starting a conversation (or reopening the existing one)
// ---------------------------------------------------------------------

// "Ask the seller" on a product page
export async function startProductChat(viewer: Viewer, productId: string) {
  const product = await prisma.product.findFirst({
    where: { id: productId, isActive: true },
    select: { id: true, title: true, seller: { select: { userId: true } } },
  });
  if (!product) throw new AppError(404, "Product not found.");
  if (product.seller.userId === viewer.id) throw new AppError(400, "This is your own product.");

  // Asking about the same product again reopens the same chat
  const existing = await prisma.conversation.findFirst({
    where: { customerId: viewer.id, productId, isSupport: false },
    select: { id: true },
  });
  if (existing) return existing;

  return prisma.conversation.create({
    data: {
      customerId: viewer.id,
      supportUserId: product.seller.userId,
      productId,
      subject: product.title,
    },
    select: { id: true },
  });
}

// "Get help" on an order page
export async function startOrderChat(viewer: Viewer, orderId: string) {
  const order = await prisma.order.findFirst({
    where: { id: orderId, customerId: viewer.id }, // only your own orders
    select: { id: true, orderNumber: true },
  });
  if (!order) throw new AppError(404, "Order not found.");

  const existing = await prisma.conversation.findFirst({
    where: { customerId: viewer.id, orderId, isSupport: true },
    select: { id: true },
  });
  if (existing) return existing;

  return prisma.conversation.create({
    data: { customerId: viewer.id, isSupport: true, orderId, subject: `Help with order ${order.orderNumber}` },
    select: { id: true },
  });
}

// ---------------------------------------------------------------------
// Unread messages
// ---------------------------------------------------------------------

// "Messages the viewer has not read yet" = messages from the OTHER side with readAt still empty.
//   customer side: anything not sent by me
//   seller side:   anything not sent by me (only two people in the chat)
//   admin side:    anything not sent by an admin (several admins share support chats)
function unreadWhere(viewer: Viewer): Prisma.MessageWhereInput {
  const sides: Prisma.MessageWhereInput[] = [
    { conversation: { customerId: viewer.id }, senderId: { not: viewer.id } },
    { conversation: { isSupport: false, supportUserId: viewer.id }, senderId: { not: viewer.id } },
  ];
  if (viewer.role === "ADMIN") {
    sides.push({ conversation: { isSupport: true }, sender: { role: { not: "ADMIN" } } });
  }
  return { readAt: null, OR: sides };
}

// Total for the navbar badge
export function unreadCount(viewer: Viewer) {
  return prisma.message.count({ where: unreadWhere(viewer) });
}

// Marks the other side's messages in this conversation as read. Returns how many changed.
export async function markRead(viewer: Viewer, id: string) {
  const { conv, side } = await findConversation(viewer, id);
  const readAt = new Date();
  const { count } = await prisma.message.updateMany({
    where: {
      conversationId: id,
      readAt: null,
      // customer reads the staff's messages; staff read the customer's messages
      senderId: side === "customer" ? { not: conv.customerId } : conv.customerId,
    },
    data: { readAt },
  });
  return { conv, side, count, readAt };
}

// ---------------------------------------------------------------------
// Conversation list and details
// ---------------------------------------------------------------------

const conversationInclude = {
  customer: { select: { name: true } },
  supportUser: { select: { name: true, sellerProfile: { select: { storeName: true } } } },
  product: {
    select: {
      id: true,
      title: true,
      slug: true,
      minPrice: true,
      images: { orderBy: { position: "asc" }, take: 1, select: { url: true } },
    },
  },
  order: { select: { id: true, orderNumber: true, status: true, total: true, createdAt: true } },
  // the newest message, for the preview line in the list
  messages: { orderBy: { createdAt: "desc" }, take: 1, select: { body: true, senderId: true, createdAt: true } },
} satisfies Prisma.ConversationInclude;

type ConversationRow = Prisma.ConversationGetPayload<{ include: typeof conversationInclude }>;

// Turns a database row into what the chat pages need, seen from the viewer's side
function shapeConversation(row: ConversationRow, side: Side, unread: number) {
  // The name shown at the top of the chat: who you are talking to
  let otherName: string;
  if (side === "customer") {
    otherName = row.isSupport
      ? "TechStore support"
      : (row.supportUser?.sellerProfile?.storeName ?? row.supportUser?.name ?? "Seller");
  } else {
    otherName = row.customer.name;
  }

  const last = row.messages[0];
  return {
    id: row.id,
    kind: row.isSupport ? ("order" as const) : ("product" as const),
    side,
    otherName,
    // for support chats: which admin answered first ("assigned agent")
    assignedTo: row.isSupport ? (row.supportUser?.name ?? null) : null,
    product: row.product && {
      id: row.product.id,
      title: row.product.title,
      slug: row.product.slug,
      price: Number(row.product.minPrice),
      image: row.product.images[0]?.url ?? null,
    },
    order: row.order && {
      id: row.order.id,
      orderNumber: row.order.orderNumber,
      status: row.order.status,
      total: Number(row.order.total),
      createdAt: row.order.createdAt,
    },
    lastMessage: last ? { body: last.body, mine: isFromMySide(side, last.senderId, row.customerId) } : null,
    lastMessageAt: row.lastMessageAt,
    unread,
  };
}

// Was this message written by the viewer's side of the conversation?
function isFromMySide(side: Side, senderId: string, customerId: string) {
  const fromCustomer = senderId === customerId;
  return side === "customer" ? fromCustomer : !fromCustomer;
}

// All conversations of the viewer, newest activity first
export async function listConversations(viewer: Viewer) {
  const where: Prisma.ConversationWhereInput = {
    OR: [
      { customerId: viewer.id },
      // The staff side only sees a chat once the customer has written something
      { isSupport: false, supportUserId: viewer.id, messages: { some: {} } },
      ...(viewer.role === "ADMIN" ? [{ isSupport: true, messages: { some: {} } }] : []),
    ],
  };
  const rows = await prisma.conversation.findMany({
    where,
    include: conversationInclude,
    orderBy: { lastMessageAt: "desc" },
    take: 50, // plenty for a demo; older chats would need paging
  });

  // Unread count per conversation, in one query
  const counts = await prisma.message.groupBy({
    by: ["conversationId"],
    where: { ...unreadWhere(viewer), conversationId: { in: rows.map((r) => r.id) } },
    _count: { _all: true },
  });
  const unreadById = new Map(counts.map((c) => [c.conversationId, c._count._all]));

  return rows.map((row) => shapeConversation(row, sideOf(viewer, row)!, unreadById.get(row.id) ?? 0));
}

// One conversation (the header and attached card of the chat window)
export async function getConversation(viewer: Viewer, id: string) {
  const { side } = await findConversation(viewer, id);
  const row = await prisma.conversation.findUniqueOrThrow({ where: { id }, include: conversationInclude });
  const unread = await prisma.message.count({ where: { ...unreadWhere(viewer), conversationId: id } });
  return shapeConversation(row, side, unread);
}

// ---------------------------------------------------------------------
// Messages
// ---------------------------------------------------------------------

const messageSelect = {
  id: true,
  body: true,
  senderId: true,
  readAt: true,
  createdAt: true,
  sender: { select: { name: true, role: true } },
} satisfies Prisma.MessageSelect;

type MessageRow = Prisma.MessageGetPayload<{ select: typeof messageSelect }>;

// A message as the client receives it. `fromCustomer` tells the client which
// side wrote it, so each viewer can put it on the left or the right.
function shapeMessage(m: MessageRow, customerId: string) {
  return {
    id: m.id,
    body: m.body,
    senderId: m.senderId,
    senderName: m.sender.name,
    fromCustomer: m.senderId === customerId,
    readAt: m.readAt,
    createdAt: m.createdAt,
  };
}
export type ChatMessage = ReturnType<typeof shapeMessage>;

// One page of history, oldest first. `before` loads the page before that time
// (used when the user scrolls up).
export async function listMessages(viewer: Viewer, id: string, before?: string) {
  const { conv } = await findConversation(viewer, id);
  const rows = await prisma.message.findMany({
    where: { conversationId: id, ...(before ? { createdAt: { lt: new Date(before) } } : {}) },
    select: messageSelect,
    orderBy: { createdAt: "desc" },
    take: PAGE_SIZE + 1, // one extra tells us whether there are older messages
  });
  const hasMore = rows.length > PAGE_SIZE;
  const page = rows.slice(0, PAGE_SIZE).reverse();
  return { messages: page.map((m) => shapeMessage(m, conv.customerId)), hasMore };
}

// Saves a new message. The caller (controller) then broadcasts it.
export async function sendMessage(viewer: Viewer, id: string, body: string) {
  const { conv, side } = await findConversation(viewer, id);

  const message = await prisma.$transaction(async (tx) => {
    const created = await tx.message.create({
      data: { conversationId: id, senderId: viewer.id, body },
      select: messageSelect,
    });
    await tx.conversation.update({
      where: { id },
      data: {
        lastMessageAt: created.createdAt,
        // The first admin to answer a support chat becomes its assigned agent
        ...(conv.isSupport && side === "staff" && !conv.supportUserId ? { supportUserId: viewer.id } : {}),
      },
    });
    return created;
  });

  return { conv, message: shapeMessage(message, conv.customerId) };
}
