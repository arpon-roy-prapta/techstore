// Checks who is opening a socket connection, before it is accepted.
//
// 1. The login cookie ("token"), the same httpOnly JWT the API uses.
//    Works on localhost, where the website and the API share cookies.
// 2. Otherwise a short-lived socket ticket sent in `auth.ticket`
//    (see utils/jwt.ts), for production where the cookie can't reach the API.
//
// Like requireAuth, the user is then loaded from the database, so a blocked
// user cannot connect and the role is always the current one.
import { parse } from "cookie";
import type { Socket } from "socket.io";
import type { Role } from "../generated/prisma/enums.js";
import { prisma } from "../utils/prisma.js";
import { AUTH_COOKIE, verifySocketTicket, verifyToken } from "../utils/jwt.js";

export type SocketUser = { id: string; role: Role };

export async function authenticateSocket(socket: Socket, next: (err?: Error) => void) {
  try {
    const cookies = parse(socket.handshake.headers.cookie ?? "");
    const userId = verifyToken(cookies[AUTH_COOKIE])?.sub ?? verifySocketTicket(socket.handshake.auth?.ticket);
    if (!userId) return next(new Error("Please log in to use chat."));

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, role: true, isActive: true },
    });
    if (!user || !user.isActive) return next(new Error("Please log in to use chat."));

    socket.data.user = { id: user.id, role: user.role } satisfies SocketUser;
    next();
  } catch (err) {
    console.error("Socket auth failed:", err);
    next(new Error("Chat is unavailable right now."));
  }
}
