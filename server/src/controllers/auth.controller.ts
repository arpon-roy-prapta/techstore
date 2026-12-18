import type { Request, Response } from "express";
import * as authService from "../services/auth.service.js";
import { findPublicUser } from "../services/user.service.js";
import { AUTH_COOKIE, clearAuthCookie, setAuthCookie, verifyToken } from "../utils/jwt.js";

// POST /api/auth/register  -> creates a customer account and logs them in
export async function register(req: Request, res: Response) {
  const user = await authService.register(req.body);
  setAuthCookie(res, { sub: user.id, role: user.role });
  res.status(201).json({ user });
}

// POST /api/auth/login
export async function login(req: Request, res: Response) {
  const user = await authService.login(req.body);
  setAuthCookie(res, { sub: user.id, role: user.role });
  res.json({ user });
}

// POST /api/auth/logout
export function logout(_req: Request, res: Response) {
  clearAuthCookie(res);
  res.json({ message: "Logged out." });
}

// GET /api/auth/me  -> { user } for a logged-in user, { user: null } for a guest.
// (Answering 200 for guests keeps the browser console free of 401 errors on every page.)
export async function me(req: Request, res: Response) {
  const payload = verifyToken(req.cookies?.[AUTH_COOKIE]);
  const user = payload ? await findPublicUser(payload.sub) : null;

  if (!user) {
    if (payload) clearAuthCookie(res); // cookie for a deleted or blocked user
    res.json({ user: null });
    return;
  }
  // Refresh the cookie so the role inside it is up to date (e.g. after seller approval)
  setAuthCookie(res, { sub: user.id, role: user.role });
  res.json({ user });
}
