import type { NextConfig } from "next";

// Where the Express API runs. Only the Next.js server uses this value.
const API_URL = process.env.API_URL ?? "http://localhost:5000";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // The browser always calls /api/... on the website's own address, and
  // Next.js forwards it to the Express API. Because the API then looks like
  // the same site, the login cookie works safely with sameSite "lax", and
  // the proxy (proxy.ts) can see it to protect pages.
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${API_URL}/api/:path*` }];
  },
};

export default nextConfig;
