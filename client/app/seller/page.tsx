"use client";

// Seller dashboard: sales numbers, a 30-day sales chart, best sellers,
// product counts and the items that need restocking.
import Link from "next/link";
import { AlertTriangle, Boxes, Clock, Eye, EyeOff, PackageX, PackagePlus, ShoppingBag, TrendingUp, Truck } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useApi } from "@/lib/useApi";
import { formatPrice } from "@/lib/format";
import type { SellerDashboard } from "@/lib/types";
import StockBadge from "@/components/seller/StockBadge";
import StatCard from "@/components/stats/StatCard";
import SalesChart, { type DayPoint } from "@/components/stats/SalesChart";
import BestSellers, { type BestSeller } from "@/components/stats/BestSellers";
import { Alert, Button } from "@/components/ui";

type SellerStats = {
  totals: { sales: number; orders: number; pending: number; toShip: number };
  bestSellers: BestSeller[];
  chart: DayPoint[];
};

export default function SellerDashboardPage() {
  const { user } = useAuth();
  const { data, error, reload } = useApi<SellerDashboard>("/seller/dashboard");
  const stats = useApi<SellerStats>("/seller/stats");
  const totals = stats.data?.totals;

  const cards = data
    ? [
        { label: "Products", value: data.stats.products, icon: Boxes, color: "text-blue-600 bg-blue-50", href: "/seller/products" },
        { label: "Visible in shop", value: data.stats.active, icon: Eye, color: "text-green-700 bg-green-50", href: "/seller/products" },
        { label: "Hidden", value: data.stats.hidden, icon: EyeOff, color: "text-zinc-600 bg-zinc-100", href: "/seller/products?filter=hidden" },
        { label: "Low stock", value: data.stats.lowStock, icon: AlertTriangle, color: "text-amber-700 bg-amber-50", href: "/seller/stock?filter=low" },
        { label: "Out of stock", value: data.stats.outOfStock, icon: PackageX, color: "text-red-700 bg-red-50", href: "/seller/stock?filter=out" },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-blue-600">Seller dashboard</p>
          <h1 className="text-2xl font-bold text-zinc-900">Welcome back, {user?.name.split(" ")[0]}</h1>
        </div>
        <Link
          href="/seller/products/new"
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          <PackagePlus className="h-4 w-4" /> Add product
        </Link>
      </div>

      {error && (
        <div className="space-y-3">
          <Alert type="error">{error}</Alert>
          <Button variant="secondary" onClick={reload}>
            Try again
          </Button>
        </div>
      )}

      {/* Sales (cancelled orders and delivery fees are not counted) */}
      {stats.error && <Alert type="error">{stats.error}</Alert>}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {totals ? (
          <>
            <StatCard label="Total sales" value={formatPrice(totals.sales)} icon={TrendingUp} color="text-green-700 bg-green-50" hint="All time, without delivery fees" />
            <StatCard label="Orders" value={totals.orders} icon={ShoppingBag} color="text-blue-600 bg-blue-50" href="/seller/orders" hint="Not counting cancelled" />
            <StatCard label="Pending orders" value={totals.pending} icon={Clock} color="text-amber-700 bg-amber-50" href="/seller/orders?status=PENDING" hint="Waiting for you to confirm" />
            <StatCard label="To pack or ship" value={totals.toShip} icon={Truck} color="text-purple-700 bg-purple-50" href="/seller/orders?status=CONFIRMED" hint="Confirmed or packed" />
          </>
        ) : (
          !stats.error && Array.from({ length: 4 }, (_, i) => <div key={i} className="h-36 animate-pulse rounded-2xl bg-zinc-100" />)
        )}
      </div>

      <div className="grid grid-cols-1 gap-4">
        <section className="rounded-2xl border border-zinc-200 bg-white p-5">
          <h2 className="mb-2 font-semibold text-zinc-900">Sales, last 30 days</h2>
          {stats.data ? <SalesChart data={stats.data.chart} /> : <div className="h-60 animate-pulse rounded-xl bg-zinc-100" />}
        </section>
        <section className="rounded-2xl border border-zinc-200 bg-white p-5">
          <h2 className="mb-4 font-semibold text-zinc-900">Best-selling products</h2>
          {stats.data ? <BestSellers items={stats.data.bestSellers} /> : <div className="h-60 animate-pulse rounded-xl bg-zinc-100" />}
        </section>
      </div>

      <h2 className="pt-2 font-semibold text-zinc-900">Products and stock</h2>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {data
          ? cards.map(({ label, value, icon: Icon, color, href }) => (
              <Link key={label} href={href} className="rounded-2xl border border-zinc-200 bg-white p-4 hover:shadow-md">
                <span className={`inline-flex rounded-lg p-2 ${color}`}>
                  <Icon className="h-5 w-5" />
                </span>
                <p className="mt-3 text-2xl font-bold text-zinc-900">{value}</p>
                <p className="text-sm text-zinc-500">{label}</p>
              </Link>
            ))
          : !error &&
            Array.from({ length: 5 }, (_, i) => <div key={i} className="h-32 animate-pulse rounded-2xl bg-zinc-100" />)}
      </div>

      <section className="rounded-2xl border border-zinc-200 bg-white p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-semibold text-zinc-900">
            <AlertTriangle className="h-5 w-5 text-amber-500" /> Needs restocking
          </h2>
          <Link href="/seller/stock?filter=low" className="text-sm font-medium text-blue-600 hover:underline">
            Manage stock
          </Link>
        </div>
        {data && data.lowStockItems.length === 0 && (
          <p className="text-sm text-zinc-500">All your products have 5 or more in stock. Nice work!</p>
        )}
        <ul className="divide-y divide-zinc-100">
          {data?.lowStockItems.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <div className="min-w-0">
                <Link href={`/seller/products/${item.product.id}/edit`} className="font-medium text-zinc-900 hover:text-blue-600">
                  {item.product.title}
                </Link>
                <p className="text-xs text-zinc-500">
                  {item.name} · SKU {item.sku}
                </p>
              </div>
              <StockBadge stock={item.stock} />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
