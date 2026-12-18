import type { Request, Response } from "express";
import * as authService from "../services/auth.service.js";
import { getPublicUser } from "../services/user.service.js";
import { clearAuthCookie, setAuthCookie } from "../utils/jwt.js";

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

// GET /api/auth/me  -> the logged-in user (401 if not logged in)
export async function me(req: Request, res: Response) {
  const user = await getPublicUser(req.user!.id);
  // Refresh the cookie so the role inside it is up to date (e.g. after seller approval)
  setAuthCookie(res, { sub: user.id, role: user.role });
  res.json({ user });
}
