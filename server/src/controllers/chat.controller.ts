// Chat endpoints. Every message is saved through the API first; then the
// matching socket event is pushed to everyone in the conversation (emitTo).
import type { Request, Response } from "express";
import * as chat from "../services/chat.service.js";
import { emitTo } from "../sockets/index.js";
import { signSocketTicket } from "../utils/jwt.js";
import { messagesQuerySchema } from "../validators/chat.schemas.js";

const viewer = (req: Request): chat.Viewer => req.user!;

// GET /api/chat/socket-ticket -> a 60-second ticket for opening the socket
export function socketTicket(req: Request, res: Response) {
  res.json({ ticket: signSocketTicket(req.user!.id) });
}

// GET /api/chat/unread-count -> the navbar badge
export async function unreadCount(req: Request, res: Response) {
  res.json({ count: await chat.unreadCount(viewer(req)) });
}

// POST /api/chat/product/:productId -> "Ask the seller"
export async function startProductChat(req: Request, res: Response) {
  const conversation = await chat.startProductChat(viewer(req), String(req.params.productId));
  res.status(201).json({ conversationId: conversation.id });
}

// POST /api/chat/order/:orderId -> "Get help"
export async function startOrderChat(req: Request, res: Response) {
  const conversation = await chat.startOrderChat(viewer(req), String(req.params.orderId));
  res.status(201).json({ conversationId: conversation.id });
}

// GET /api/chat/conversations
export async function listConversations(req: Request, res: Response) {
  res.json({ conversations: await chat.listConversations(viewer(req)) });
}

// GET /api/chat/conversations/:id
export async function getConversation(req: Request, res: Response) {
  res.json({ conversation: await chat.getConversation(viewer(req), String(req.params.id)) });
}

// GET /api/chat/conversations/:id/messages?before=
export async function listMessages(req: Request, res: Response) {
  const { before } = messagesQuerySchema.parse(req.query);
  res.json(await chat.listMessages(viewer(req), String(req.params.id), before));
}

// POST /api/chat/conversations/:id/messages { body }
export async function sendMessage(req: Request, res: Response) {
  const { conv, message } = await chat.sendMessage(viewer(req), String(req.params.id), req.body.body);
  emitTo(chat.roomsFor(conv), "message:new", { conversationId: conv.id, message });
  res.status(201).json({ message });
}

// POST /api/chat/conversations/:id/read
export async function markRead(req: Request, res: Response) {
  const { conv, side, count, readAt } = await chat.markRead(viewer(req), String(req.params.id));
  // Tell both sides: the sender sees "Seen", the reader's other tabs update their badge
  if (count > 0) emitTo(chat.roomsFor(conv), "conversation:read", { conversationId: conv.id, side, readAt });
  res.json({ count });
}
