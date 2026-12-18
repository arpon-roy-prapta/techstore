"use client";

// Seller dashboard: product counts and the items that need restocking.
import Link from "next/link";
import { AlertTriangle, Boxes, Eye, EyeOff, PackageX, PackagePlus } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useApi } from "@/lib/useApi";
import type { SellerDashboard } from "@/lib/types";
import StockBadge from "@/components/seller/StockBadge";
import { Alert, Button } from "@/components/ui";

export default function SellerDashboardPage() {
  const { user } = useAuth();
  const { data, error, reload } = useApi<SellerDashboard>("/seller/dashboard");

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
