// Route protection.
//
//   router.get("/me", requireAuth, handler)                 -> any logged-in user
//   router.get("/x", requireAuth, requireRole("ADMIN"), h)  -> admins only
//
// requireAuth checks the JWT cookie AND loads the user from the database, so
// a blocked user, or a customer who was just approved as a seller, is handled
// correctly right away (the role in the database is the source of truth).
import type { NextFunction, Request, Response } from "express";
import type { Role } from "../generated/prisma/enums.js";
import { prisma } from "../utils/prisma.js";
import { AUTH_COOKIE, clearAuthCookie, verifyToken } from "../utils/jwt.js";
import { AppError } from "../utils/AppError.js";

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const payload = verifyToken(req.cookies?.[AUTH_COOKIE]);
  if (!payload) throw new AppError(401, "Please log in to continue.");

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: { id: true, role: true, isActive: true },
  });

  if (!user || !user.isActive) {
    clearAuthCookie(res);
    throw new AppError(401, "Your session has ended. Please log in again.");
  }

  req.user = { id: user.id, role: user.role };
  next();
}

// Use after requireAuth. Allows only the listed roles.
export function requireRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      throw new AppError(403, "You do not have permission to do this.");
    }
    next();
  };
}
