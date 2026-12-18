import type { NextConfig } from "next";

// Where the Express API runs. Only the Next.js server uses this value.
const API_URL = process.env.API_URL ?? "http://localhost:5000";

const nextConfig: NextConfig = {
  poweredByHeader: false, // do not advertise "Next.js"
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
    loader: "custom", // lib/imageLoader.ts: Cloudinary resizes photos to the size the screen needs
    loaderFile: "./lib/imageLoader.ts",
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
  // Security headers on every page (the API adds its own with Helmet)
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" }, // nobody can embed our pages in a frame (clickjacking)
          { key: "X-Content-Type-Options", value: "nosniff" }, // browsers must respect the declared file type
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }, // HTTPS only (ignored on http://localhost)
        ],
      },
    ];
  },
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${API_URL}/api/:path*` }];
  },
};

export default nextConfig;
