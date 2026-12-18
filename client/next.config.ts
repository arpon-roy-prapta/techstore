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
  // Product images come from these hosts; Next.js resizes them and serves
  // modern formats (WebP/AVIF) so pages load fast.
  images: {
    remotePatterns: [
      // Demo placeholder images (the text is in the query string, so any search is allowed)
      { protocol: "https", hostname: "placehold.co", pathname: "/**" },
      // Real product photos uploaded by sellers
      { protocol: "https", hostname: "res.cloudinary.com", pathname: "/**", search: "" },
    ],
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
