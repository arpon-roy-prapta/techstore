// Builds the Express app: security middleware, routes and error handling.
import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import { env } from "./config/env.js";
import apiRoutes from "./routes/index.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";
import { apiLimiter } from "./middleware/rateLimit.js";

export const app = express();

// The API sits behind a proxy (Next.js rewrites locally, Render in production).
// Trust the proxies in front of us (TRUST_PROXY of them) so req.ip and req.secure are correct.
app.set("trust proxy", env.TRUST_PROXY);

app.disable("x-powered-by"); // do not advertise "Express" to attackers
app.use(helmet()); // secure HTTP headers (CSP, HSTS, no-sniff, frame protection, ...)
app.use(cors({ origin: env.CLIENT_URL, credentials: true })); // only our client, with cookies
app.use(express.json({ limit: "1mb" })); // read JSON bodies
app.use(cookieParser()); // read cookies (JWT will live in an httpOnly cookie)

app.use("/api", apiLimiter, apiRoutes); // rate limit first, then the routes

// These two must come last
app.use(notFound);
app.use(errorHandler);
