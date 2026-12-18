// Reads and checks environment variables once, at startup.
// If something required is missing, the server stops with a clear message
// instead of failing later in a confusing way.
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().default(5000),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required (see server/.env.example)"),
  // The URL of the Next.js app, allowed by CORS and Socket.io
  // (a trailing slash is removed, because browsers send the origin without one)
  CLIENT_URL: z
    .string()
    .default("http://localhost:3000")
    .transform((url) => url.trim().replace(/\/+$/, "")),
  // How many proxies sit in front of the API, so req.ip is the real visitor (used by rate limits).
  //   local: Next.js -> API = 1.   Production: Vercel -> Render's load balancer -> API = 2.
  TRUST_PROXY: z.coerce.number().int().min(0).max(5).default(1),
  // Secret used to sign login tokens (JWT). Long and random, never committed.
  JWT_SECRET: z.string().min(32, "JWT_SECRET must be at least 32 characters (see server/.env.example)"),
  JWT_EXPIRES_DAYS: z.coerce.number().default(7),
  // Cloudinary image hosting (optional: without them, image upload is turned off)
  CLOUDINARY_CLOUD_NAME: z.string().optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment variables:", z.prettifyError(parsed.error));
  process.exit(1);
}

export const env = parsed.data;
export const isProduction = env.NODE_ENV === "production";
