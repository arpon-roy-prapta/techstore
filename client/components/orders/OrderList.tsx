"use client";

// The list of orders with status tabs, search and pages.
// Shared by "My orders" (customer), the seller's orders and the admin's orders;
// `view` decides which extra columns are shown.
// The status, search and page are kept in the URL, like the catalog filters.
import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronRight, Package, Search } from "lucide-react";
import { useApi } from "@/lib/useApi";
import { formatPrice } from "@/lib/format";
import type { OrderList as OrderListData, OrderStatus } from "@/lib/types";
import { Alert, Spinner } from "@/components/ui";
import Pagination from "@/components/catalog/Pagination";
import { OrderStatusBadge, PAYMENT_LABEL, STATUS_LABEL, formatDate } from "./orderStatus";

const TABS: (OrderStatus | "ALL")[] = ["ALL", "PENDING", "CONFIRMED", "PACKED", "SHIPPED", "DELIVERED", "CANCELLED"];

type Props = {
  apiPath: string; // "/orders", "/seller/orders" or "/admin/orders"
  linkBase: string; // where an order's detail page lives
  view: "customer" | "seller" | "admin";
};

export default function OrderList({ apiPath, linkBase, view }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const status = params.get("status") ?? "ALL";
  const q = params.get("search") ?? "";
  const page = Number(params.get("page") ?? 1);

  // Changes one URL parameter (and goes back to page 1 unless the page changed)
  function setParam(key: string, value: string | null) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.delete("page");
    router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false });
  }

  // The search box updates the URL 300 ms after the user stops typing
  const [search, setSearch] = useState(q);
  useEffect(() => {
    if (search.trim() === q) return;
    const timer = setTimeout(() => setParam("search", search.trim() || null), 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const query = new URLSearchParams({ status, page: String(page), ...(q ? { q } : {}) });
  const { data, error, loading } = useApi<OrderListData>(`${apiPath}?${query}`);
  const allCount = data ? Object.values(data.statusCounts).reduce((a, b) => a + (b ?? 0), 0) : 0;

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={view === "customer" ? "Search by order number or product" : "Search by order number, customer or product"}
          aria-label="Search orders"
          className="w-full rounded-lg border border-zinc-300 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        />
      </div>

      {/* Status tabs with counts */}
      <div className="-mx-4 overflow-x-auto px-4">
        <div className="flex w-max gap-1 rounded-lg bg-zinc-100 p-1" role="tablist">
          {TABS.map((tab) => {
            const count = tab === "ALL" ? allCount : (data?.statusCounts[tab] ?? 0);
            const active = status === tab;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setParam("status", tab === "ALL" ? null : tab)}
                className={`whitespace-nowrap rounded-md px-3 py-1.5 text-sm ${
                  active ? "bg-white font-semibold text-zinc-900 shadow-sm" : "text-zinc-600 hover:text-zinc-900"
                }`}
              >
                {tab === "ALL" ? "All" : STATUS_LABEL[tab]}
                {data && <span className="ml-1 text-xs text-zinc-400">{count}</span>}
              </button>
            );
          })}
        </div>
      </div>

      {error && <Alert type="error">{error}</Alert>}
      {!data && !error && (
        <div className="flex justify-center py-16">
          <Spinner />
        </div>
      )}

      {data && data.orders.length === 0 && (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-zinc-300 py-16 text-center">
          <Package className="h-10 w-10 text-zinc-300" />
          <p className="font-medium text-zinc-700">No orders here</p>
          {view === "customer" && status === "ALL" && !q && (
            <Link href="/products" className="text-sm font-medium text-blue-600 hover:underline">
              Start shopping
            </Link>
          )}
        </div>
      )}

      {data && data.orders.length > 0 && (
        <ul className={`space-y-3 transition-opacity ${loading ? "opacity-50" : ""}`}>
          {data.orders.map((o) => (
            <li key={o.id}>
              <Link
                href={`${linkBase}/${o.id}`}
                className="flex items-center gap-4 rounded-2xl border border-zinc-200 bg-white p-4 hover:border-blue-300 hover:shadow-sm"
              >
                {/* Up to three product pictures */}
                <div className="hidden shrink-0 -space-x-3 sm:flex">
                  {o.items.map((item, i) =>
                    item.imageUrl ? (
                      <Image
                        key={i}
                        src={item.imageUrl}
                        alt=""
                        width={48}
                        height={48}
                        className="h-12 w-12 rounded-lg border-2 border-white bg-white object-contain shadow-sm"
                      />
                    ) : (
                      <div key={i} className="h-12 w-12 rounded-lg border-2 border-white bg-zinc-100" />
                    ),
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-zinc-900">{o.orderNumber}</span>
                    <OrderStatusBadge status={o.status} />
                  </div>
                  <p className="truncate text-sm text-zinc-600">
                    {o.items[0]?.title}
                    {o.itemCount > 1 && ` and ${o.itemCount - 1} more`}
                  </p>
                  <p className="text-xs text-zinc-500">
                    {formatDate(o.createdAt)}
                    {view !== "seller" && <> · Sold by {o.seller}</>}
                    {view !== "customer" && <> · Customer: {o.customer}</>}
                    {o.paymentMethod && <> · {PAYMENT_LABEL[o.paymentMethod]}</>}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-zinc-900">{formatPrice(o.total)}</p>
                </div>
                <ChevronRight className="h-5 w-5 shrink-0 text-zinc-300" />
              </Link>
            </li>
          ))}
        </ul>
      )}

      {data && data.pagination.totalPages > 1 && (
        <Pagination
          page={data.pagination.page}
          totalPages={data.pagination.totalPages}
          onPage={(p) => setParam("page", p > 1 ? String(p) : null)}
        />
      )}
    </div>
  );
}
