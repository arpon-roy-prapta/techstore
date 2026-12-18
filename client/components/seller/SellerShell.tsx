"use client";

// Frame of every seller page: a sidebar (a scrolling tab bar on phones) and the page.
// Only approved sellers get in; RequireRole sends everyone else away.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Boxes, ClipboardList, LayoutDashboard, MessageSquare, PackagePlus, Store, Warehouse } from "lucide-react";
import RequireRole from "@/components/RequireRole";
import { Alert } from "@/components/ui";

const links = [
  { href: "/seller", label: "Dashboard", icon: LayoutDashboard },
  { href: "/seller/products", label: "Products", icon: Boxes },
  { href: "/seller/products/new", label: "Add product", icon: PackagePlus },
  { href: "/seller/stock", label: "Stock", icon: Warehouse },
  { href: "/seller/orders", label: "Orders", icon: ClipboardList, soon: true },
  { href: "/seller/messages", label: "Messages", icon: MessageSquare, soon: true },
];

// The most specific link that matches the current page is highlighted
function activeHref(pathname: string) {
  return links
    .map((l) => l.href)
    .filter((href) => pathname === href || pathname.startsWith(`${href}/`))
    .sort((a, b) => b.length - a.length)[0];
}

export default function SellerShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const active = activeHref(pathname);

  return (
    <RequireRole roles={["SELLER"]}>
      {(user) => (
        <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 lg:flex-row">
          <aside className="lg:w-56 lg:shrink-0">
            <div className="mb-3 hidden items-center gap-2 lg:flex">
              <Store className="h-5 w-5 text-blue-600" />
              <p className="truncate font-semibold text-zinc-900">{user.sellerProfile?.storeName ?? "My shop"}</p>
            </div>
            <nav
              aria-label="Seller menu"
              className="-mx-4 flex gap-1 overflow-x-auto border-b border-zinc-200 px-4 pb-2 lg:mx-0 lg:flex-col lg:border-0 lg:px-0"
            >
              {links.map(({ href, label, icon: Icon, soon }) =>
                soon ? (
                  <span
                    key={href}
                    className="flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm text-zinc-400"
                    title="Coming soon"
                  >
                    <Icon className="h-4 w-4" /> {label}
                    <span className="rounded bg-zinc-100 px-1.5 text-[10px] uppercase">soon</span>
                  </span>
                ) : (
                  <Link
                    key={href}
                    href={href}
                    aria-current={active === href ? "page" : undefined}
                    className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
                      active === href ? "bg-blue-50 text-blue-700" : "text-zinc-700 hover:bg-zinc-100"
                    }`}
                  >
                    <Icon className="h-4 w-4" /> {label}
                  </Link>
                ),
              )}
            </nav>
          </aside>

          <div className="min-w-0 flex-1">
            {user.sellerProfile?.status !== "APPROVED" ? (
              <Alert type="error">Your seller account is not active. Please contact support.</Alert>
            ) : (
              children
            )}
          </div>
        </div>
      )}
    </RequireRole>
  );
}
