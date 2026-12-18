"use client";

// Admin dashboard: platform numbers, a 30-day sales chart, best sellers,
// orders by status, and links to every admin tool.
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import {
  ArrowRight,
  Ban,
  ClipboardList,
  FolderTree,
  Headset,
  Package,
  ShieldCheck,
  ShoppingBag,
  Store,
  TrendingUp,
  Users,
} from "lucide-react";
import { useChat } from "@/context/ChatContext";
import RequireRole from "@/components/RequireRole";
import { useApi } from "@/lib/useApi";
import { formatPrice } from "@/lib/format";
import type { OrderStatus } from "@/lib/types";
import { FLOW, OrderStatusBadge } from "@/components/orders/orderStatus";
import StatCard from "@/components/stats/StatCard";
import SalesChart, { type DayPoint } from "@/components/stats/SalesChart";
import BestSellers, { type BestSeller } from "@/components/stats/BestSellers";
import { Alert } from "@/components/ui";

type AdminStats = {
  totals: {
    sales: number;
    orders: number;
    customers: number;
    sellers: number;
    blockedUsers: number;
    pendingSellers: number;
    products: number;
  };
  ordersByStatus: Partial<Record<OrderStatus, number>>;
  bestSellers: BestSeller[];
  chart: DayPoint[];
};

// A big link to one admin tool, with an optional red count
function ToolLink({ href, icon: Icon, title, text, count }: { href: string; icon: LucideIcon; title: string; text: string; count?: number }) {
  return (
    <Link href={href} className="flex items-center gap-4 rounded-2xl border border-zinc-200 bg-white p-4 hover:shadow-md">
      <Icon className="h-10 w-10 shrink-0 rounded-xl bg-blue-50 p-2 text-blue-600" />
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-zinc-900">{title}</p>
        <p className="text-sm text-zinc-500">{text}</p>
      </div>
      {!!count && <span className="rounded-full bg-red-500 px-2.5 py-0.5 text-xs font-bold text-white">{count}</span>}
      <ArrowRight className="h-5 w-5 shrink-0 text-zinc-400" />
    </Link>
  );
}

export default function AdminDashboard() {
  const { unread } = useChat();
  const { data, error } = useApi<AdminStats>("/admin/stats");
  const t = data?.totals;

  return (
    <RequireRole roles={["ADMIN"]}>
      {(user) => (
        <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:py-10">
          <title>Admin dashboard | TechStore</title>
          <div>
            <p className="text-sm font-medium text-blue-600">Admin dashboard</p>
            <h1 className="text-2xl font-bold text-zinc-900">Hello, {user.name}</h1>
          </div>

          {error && <Alert type="error">{error}</Alert>}

          {/* Platform numbers */}
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
            {t ? (
              <>
                <StatCard label="Total sales" value={formatPrice(t.sales)} icon={TrendingUp} color="text-green-700 bg-green-50" hint="Without delivery fees" />
                <StatCard label="Orders" value={t.orders} icon={ShoppingBag} color="text-blue-600 bg-blue-50" href="/admin/orders" hint="Not counting cancelled" />
                <StatCard label="Customers" value={t.customers} icon={Users} color="text-sky-700 bg-sky-50" href="/admin/users?role=CUSTOMER" />
                <StatCard label="Sellers" value={t.sellers} icon={Store} color="text-purple-700 bg-purple-50" href="/admin/users?role=SELLER" />
                <StatCard label="Products in shop" value={t.products} icon={Package} color="text-zinc-700 bg-zinc-100" />
                <StatCard label="Blocked users" value={t.blockedUsers} icon={Ban} color="text-red-700 bg-red-50" href="/admin/users?status=blocked" />
              </>
            ) : (
              !error && Array.from({ length: 6 }, (_, i) => <div key={i} className="h-32 animate-pulse rounded-2xl bg-zinc-100" />)
            )}
          </div>

          {/* Admin tools */}
          <div className="grid gap-3 md:grid-cols-2">
            <ToolLink href="/admin/orders" icon={ClipboardList} title="All orders" text="See every order and update its status." />
            <ToolLink href="/admin/messages" icon={Headset} title="Support inbox" text="Answer customers' “Get help” chats." count={unread} />
            <ToolLink href="/admin/sellers" icon={ShieldCheck} title="Seller approvals" text="Approve or reject “Become a seller” applications." count={t?.pendingSellers} />
            <ToolLink href="/admin/users" icon={Users} title="Users" text="Find accounts and block or unblock them." />
            <ToolLink href="/admin/catalog" icon={FolderTree} title="Categories & brands" text="Add, rename or remove categories and brands." />
          </div>

          <div className="grid grid-cols-1 gap-4">
            <section className="rounded-2xl border border-zinc-200 bg-white p-5">
              <h2 className="mb-2 font-semibold text-zinc-900">Sales, last 30 days</h2>
              {data ? <SalesChart data={data.chart} /> : <div className="h-60 animate-pulse rounded-xl bg-zinc-100" />}
            </section>
            <section className="rounded-2xl border border-zinc-200 bg-white p-5">
              <h2 className="mb-4 font-semibold text-zinc-900">Best-selling products</h2>
              {data ? <BestSellers items={data.bestSellers} /> : <div className="h-60 animate-pulse rounded-xl bg-zinc-100" />}
            </section>
          </div>

          {/* Orders by status: how many are waiting at each step */}
          {data && (
            <section className="rounded-2xl border border-zinc-200 bg-white p-5">
              <h2 className="mb-3 font-semibold text-zinc-900">Orders by status</h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                {[...FLOW, "CANCELLED" as const].map((status) => (
                  <Link
                    key={status}
                    href={`/admin/orders?status=${status}`}
                    className="rounded-xl border border-zinc-100 p-3 hover:bg-zinc-50"
                  >
                    <OrderStatusBadge status={status} />
                    <p className="mt-2 text-xl font-bold text-zinc-900">{data.ordersByStatus[status] ?? 0}</p>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </RequireRole>
  );
}
