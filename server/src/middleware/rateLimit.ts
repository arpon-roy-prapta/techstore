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
