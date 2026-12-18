// Rate limiting for the login endpoint, to slow down password guessing.
//
// Counted per email address: 5 FAILED attempts per 15 minutes. Successful
// logins are not counted. We key on the email (not the IP address) because
// all requests reach the API through the Next.js server, and because an
// attacker can easily change IP addresses but not the account they target.
import { rateLimit } from "express-rate-limit";

export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  skipSuccessfulRequests: true,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  keyGenerator: (req) => String(req.body?.email ?? "").trim().toLowerCase() || "no-email",
  message: { message: "Too many failed login attempts. Please wait 15 minutes and try again." },
});

// Payment attempts: 10 FAILED attempts per 10 minutes per user, so nobody can
// try card numbers or OTPs over and over. Runs after requireAuth.
export const payLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  keyGenerator: (req) => req.user?.id ?? "anonymous",
  message: { message: "Too many failed payment attempts. Please wait 10 minutes and try again." },
});

// Chat messages: at most 20 per 10 seconds per user, to stop spam floods.
export const messageLimiter = rateLimit({
  windowMs: 10 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  keyGenerator: (req) => req.user?.id ?? "anonymous",
  message: { message: "You're sending messages too fast. Please wait a few seconds." },
});

// Safety net for the whole API: 600 requests per minute per IP address.
// Normal browsing stays far below this; a script hammering the server does not.
export const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 600,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skip: (req) => req.path === "/health", // uptime monitors may call this often
  message: { message: "Too many requests. Please slow down and try again in a minute." },
});

// Creating accounts: 10 per hour per IP address, to stop bots filling the user table.
export const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "Too many accounts created from this connection. Please try again later." },
});

// Password changes: 5 FAILED tries per 15 minutes per user (stops guessing the current password
// from a stolen session). Runs after requireAuth.
export const passwordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  skipSuccessfulRequests: true,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  keyGenerator: (req) => req.user?.id ?? "anonymous",
  message: { message: "Too many failed attempts. Please wait 15 minutes and try again." },
});

// Image uploads: 30 per 10 minutes per user (each upload costs Cloudinary storage).
export const uploadLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 30,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  keyGenerator: (req) => req.user?.id ?? "anonymous",
  message: { message: "Too many uploads. Please wait a few minutes." },
});