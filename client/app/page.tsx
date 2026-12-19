// Home page (a Server Component).
//
// Before: the browser downloaded the page, ran the JavaScript, THEN asked the API
// for the products, so the product sections appeared late.
// Now: the Next.js server asks the API once and keeps the answer for about a
// minute ("use cache" + cacheLife("minutes")). Every visitor in that minute gets
// HTML that already contains the products, and nobody waits for the API.
import { cacheLife } from "next/cache";
import HomeView, { type HomeData } from "@/components/home/HomeView";

// Where the Express API runs (same variable next.config.ts uses)
const API_URL = process.env.API_URL ?? "http://localhost:5000";

// Load the home page sections from GET /api/home and cache the result.
// cacheLife("minutes"): refreshed in the background about once a minute.
async function getHomeData(): Promise<HomeData> {
  "use cache";
  cacheLife("minutes");
  const res = await fetch(`${API_URL}/api/home`);
  if (!res.ok) throw new Error(`GET /api/home failed with status ${res.status}`);
  return res.json();
}

export default async function Home() {
  // Failed answers are not cached. If the API is down, show the page anyway
  // and let the browser load the sections itself (HomeView handles that).
  const data = await getHomeData().catch((err) => {
    console.error("Home page data could not be loaded on the server:", err);
    return null;
  });
  return <HomeView initialData={data} />;
}
