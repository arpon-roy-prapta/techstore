"use client";

// Stock management: every variant of the seller's products with its stock.
// Change a number and press Save on that row. Low stock (< 5) and out of
// stock rows are highlighted and listed first.
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, Check } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import type { StockRow } from "@/lib/types";
import StockBadge, { LOW_STOCK } from "@/components/seller/StockBadge";
import { Alert, Button } from "@/components/ui";

const FILTERS = [
  { value: "all", label: "All" },
  { value: "low", label: "Low stock" },
  { value: "out", label: "Out of stock" },
];

export default function StockPage() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const filter = params.get("filter") ?? "all";
  const [search, setSearch] = useState("");

  const query = new URLSearchParams({ filter, ...(search.trim() ? { q: search.trim() } : {}) });
  const { data, error, loading, reload } = useApi<{ variants: StockRow[] }>(`/seller/stock?${query}`);

  const lowCount = data?.variants.filter((v) => v.stock < LOW_STOCK).length ?? 0;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-zinc-900">Stock</h1>
        <p className="text-sm text-zinc-500">Update how many of each variant you have. Fewer than {LOW_STOCK} counts as low stock.</p>
      </div>

      {filter === "all" && lowCount > 0 && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          <AlertTriangle className="h-5 w-5 shrink-0" />
          {lowCount} {lowCount === 1 ? "variant is" : "variants are"} low or out of stock. They are shown at the top.
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by product or SKU"
          aria-label="Search stock"
          className="flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        />
        <div className="flex gap-1 rounded-lg bg-zinc-100 p-1" role="group" aria-label="Filter stock">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              onClick={() => router.replace(f.value === "all" ? pathname : `${pathname}?filter=${f.value}`, { scroll: false })}
              aria-pressed={filter === f.value}
              className={`rounded-md px-3 py-1.5 text-sm font-medium ${
                filter === f.value ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-600 hover:text-zinc-900"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="space-y-3">
          <Alert type="error">{error}</Alert>
          <Button variant="secondary" onClick={reload}>
            Try again
          </Button>
        </div>
      )}
      {!data && !error && <div className="h-64 animate-pulse rounded-2xl bg-zinc-100" />}
      {data && data.variants.length === 0 && (
        <p className="rounded-2xl border border-dashed border-zinc-300 p-10 text-center text-sm text-zinc-500">
          Nothing here. {filter !== "all" && "All your variants have enough stock."}
        </p>
      )}

      {data && data.variants.length > 0 && (
        <ul className={`divide-y divide-zinc-100 rounded-2xl border border-zinc-200 bg-white ${loading ? "opacity-60" : ""}`}>
          {data.variants.map((v) => (
            // key includes the stock so the row resets after a reload
            <StockRowItem key={`${v.id}-${v.stock}`} row={v} />
          ))}
        </ul>
      )}
    </div>
  );
}

function StockRowItem({ row }: { row: StockRow }) {
  const [value, setValue] = useState(String(row.stock));
  const [saved, setSaved] = useState(row.stock);
  const [status, setStatus] = useState<"idle" | "saving" | "saved">("idle");
  const [error, setError] = useState("");

  const changed = value !== String(saved);

  async function save() {
    setStatus("saving");
    setError("");
    try {
      const { variant } = await api<{ variant: { stock: number } }>(`/seller/variants/${row.id}/stock`, {
        method: "PATCH",
        body: { stock: value },
      });
      setSaved(variant.stock);
      setValue(String(variant.stock));
      setStatus("saved");
    } catch (err) {
      setError(err instanceof ApiError ? (err.fieldErrors.stock ?? err.message) : "Could not save.");
      setStatus("idle");
    }
  }

  return (
    <li className={`flex flex-col gap-3 p-4 sm:flex-row sm:items-center ${saved < LOW_STOCK ? "bg-amber-50/50" : ""}`}>
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-zinc-200 bg-white">
          {row.image && <Image src={row.image} alt="" fill sizes="48px" className="object-contain" />}
        </div>
        <div className="min-w-0">
          <Link href={`/seller/products/${row.productId}/edit`} className="line-clamp-1 font-medium text-zinc-900 hover:text-blue-600">
            {row.productTitle}
          </Link>
          <p className="text-xs text-zinc-500">
            {row.name} · SKU {row.sku}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <StockBadge stock={saved} />
        <input
          type="number"
          min={0}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setStatus("idle");
          }}
          onKeyDown={(e) => e.key === "Enter" && changed && save()}
          aria-label={`Stock for ${row.productTitle} ${row.name}`}
          className="w-24 rounded-lg border border-zinc-300 px-3 py-1.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        />
        <Button onClick={save} disabled={!changed} loading={status === "saving"} className="w-20">
          {status === "saved" && !changed ? <Check className="h-4 w-4" /> : "Save"}
        </Button>
      </div>
      {error && <p className="text-xs text-red-600 sm:w-full">{error}</p>}
    </li>
  );
}
