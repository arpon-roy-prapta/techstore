// Socket.io: the live part of chat.
//
// How it fits together:
//   - Sending and reading messages are normal API calls (routes/chat.routes.ts),
//     so they get the same Zod validation, rate limit and error handling as
//     everything else, and every message is saved before anyone is told.
//   - After saving, the API uses emitTo() below to push the news to everyone
//     in the conversation instantly.
//   - The only thing the browser sends over the socket is "I'm typing".
//
// Rooms (a room = a group of sockets we can send to at once):
//   user:<id>  every open tab of one user
//   admins     every open tab of every admin (they share support chats)
//
// Events sent to the browser:
//   message:new        { conversationId, message }      a new message was saved
//   conversation:read  { conversationId, side, readAt } one side read the other's messages
//   typing             { conversationId }               the other side is typing
import type { Server as HttpServer } from "node:http";
import { Server } from "socket.io";
import { z } from "zod";
import { env } from "../config/env.js";
import { authenticateSocket, type SocketUser } from "./auth.js";
import { findConversation, roomsFor } from "../services/chat.service.js";

let io: Server | null = null;

const typingSchema = z.object({ conversationId: z.string().min(1).max(50) });

export function setupSockets(httpServer: HttpServer) {
  io = new Server(httpServer, {
    cors: { origin: env.CLIENT_URL, credentials: true },
  });

  // Every connection must belong to a logged-in user
  io.use(authenticateSocket);

  io.on("connection", (socket) => {
    const user = socket.data.user as SocketUser;
    socket.join(`user:${user.id}`);
    if (user.role === "ADMIN") socket.join("admins");

    // Rooms of the conversations this socket was already allowed into, so we
    // don't ask the database again on every key press
    const allowed = new Map<string, string[]>();

    // "I'm typing" -> tell the other side of the conversation (not myself)
    socket.on("typing", async (payload: unknown) => {
      const parsed = typingSchema.safeParse(payload);
      if (!parsed.success) return;
      const { conversationId } = parsed.data;
      try {
        let rooms = allowed.get(conversationId);
        if (!rooms) {
          const { conv } = await findConversation(user, conversationId); // throws if not theirs
          rooms = roomsFor(conv);
          allowed.set(conversationId, rooms);
        }
        socket.to(rooms).except(`user:${user.id}`).emit("typing", { conversationId });
      } catch {
        // not their conversation: ignore silently
      }
    });
  });

  return io;
}

// Sends an event to one or more rooms (used by the chat controller)
export function emitTo(rooms: string[], event: string, data: unknown) {
  io?.to(rooms).emit(event, data);
}
