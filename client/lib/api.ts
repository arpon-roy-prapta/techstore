// Base URL of the Express API. Set NEXT_PUBLIC_API_URL in client/.env.local
// (or on Vercel); falls back to the local dev server.
export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
