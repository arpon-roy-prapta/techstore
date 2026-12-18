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
