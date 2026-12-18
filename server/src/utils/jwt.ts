// Login tokens (JWT) and the httpOnly cookie that carries them.
//
// httpOnly  -> JavaScript in the browser cannot read the cookie (protects against XSS theft)
// secure    -> sent only over HTTPS in production
// sameSite  -> "lax": not sent on cross-site POSTs (basic CSRF protection).
//              The client calls the API through Next.js rewrites (/api/...), so
//              from the browser's point of view the API is on the same site.
import type { Response } from "express";
import jwt from "jsonwebtoken";
import type { Role } from "../generated/prisma/enums.js";
import { env, isProduction } from "../config/env.js";

export const AUTH_COOKIE = "token";

export type TokenPayload = { sub: string; role: Role };

const maxAgeMs = env.JWT_EXPIRES_DAYS * 24 * 60 * 60 * 1000;

export function signToken(payload: TokenPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn: `${env.JWT_EXPIRES_DAYS}d` });
}

// Returns the payload, or null if the token is missing, expired or forged
export function verifyToken(token: string | undefined): TokenPayload | null {
  if (!token) return null;
  try {
    return jwt.verify(token, env.JWT_SECRET) as TokenPayload;
  } catch {
    return null;
  }
}

export function setAuthCookie(res: Response, payload: TokenPayload) {
  res.cookie(AUTH_COOKIE, signToken(payload), {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    maxAge: maxAgeMs,
    path: "/",
  });
}

export function clearAuthCookie(res: Response) {
  res.clearCookie(AUTH_COOKIE, { httpOnly: true, secure: isProduction, sameSite: "lax", path: "/" });
}
