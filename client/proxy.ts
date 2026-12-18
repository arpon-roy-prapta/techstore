// Page protection that runs BEFORE a page loads (Next.js "proxy", formerly middleware).
//
// This is a quick, optimistic check: it only reads the login cookie and the
// role written inside it, to send people to the right place fast.
// The REAL security is on the API: every protected API route verifies the
// token signature and the user's current role in the database.
import { NextResponse, type NextRequest } from "next/server";

// Which roles may open which pages
const rules: { prefix: string; roles: string[] }[] = [
  { prefix: "/admin", roles: ["ADMIN"] },
  { prefix: "/seller", roles: ["SELLER"] },
  { prefix: "/account", roles: ["CUSTOMER", "SELLER", "ADMIN"] },
  { prefix: "/orders", roles: ["CUSTOMER", "SELLER", "ADMIN"] },
  { prefix: "/messages", roles: ["CUSTOMER", "SELLER"] }, // admins use /admin/messages
  { prefix: "/cart", roles: ["CUSTOMER", "SELLER"] }, // admins don't shop
  { prefix: "/wishlist", roles: ["CUSTOMER", "SELLER"] },
  { prefix: "/checkout", roles: ["CUSTOMER", "SELLER"] },
];

// Reads the (unverified) payload of a JWT: { sub, role, exp }
function readToken(token: string | undefined): { role?: string; exp?: number } | null {
  if (!token) return null;
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const data = JSON.parse(atob(payload));
    if (data.exp && data.exp * 1000 < Date.now()) return null; // expired
    return data;
  } catch {
    return null;
  }
}

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const session = readToken(request.cookies.get("token")?.value);

  // Logged-in users don't need the login / register pages
  if (session && (pathname === "/login" || pathname === "/register")) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  const rule = rules.find((r) => pathname === r.prefix || pathname.startsWith(`${r.prefix}/`));
  if (!rule) return NextResponse.next();

  // Not logged in -> login page, then come back here afterwards
  if (!session) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname + search);
    return NextResponse.redirect(loginUrl);
  }

  // Logged in but wrong role -> home page
  if (!rule.roles.includes(session.role ?? "")) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/seller/:path*", "/account/:path*", "/orders/:path*", "/messages", "/cart", "/wishlist", "/checkout/:path*", "/login", "/register"],
};
