"use client";

// The seller's own products: search, filter by stock, edit and delete.
// Search text, filter and page live in the URL (e.g. ?filter=low), so the
// dashboard can link straight to "low stock".
import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ExternalLink, Pencil, PackagePlus, Search, Trash2 } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import { formatPrice } from "@/lib/format";
import type { Pagination as PageInfo, SellerProductRow } from "@/lib/types";
import Pagination from "@/components/catalog/Pagination";
import ConfirmDialog from "@/components/seller/ConfirmDialog";
import { Alert, Button } from "@/components/ui";

const FILTERS = [
  { value: "all", label: "All" },
  { value: "low", label: "Low stock" },
  { value: "out", label: "Out of stock" },
  { value: "hidden", label: "Hidden" },
];

export default function SellerProductsPage() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const filter = params.get("filter") ?? "all";
  const page = Number(params.get("page") ?? 1);
  const q = params.get("search") ?? ""; // not "q", which the navbar search box uses

  // Changes one URL parameter (and goes back to page 1 unless the page itself changes)
  function setParam(name: string, value: string | null) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(name, value);
    else next.delete(name);
    if (name !== "page") next.delete("page");
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  }

  // Search box: wait until the user stops typing for 300 ms
  const [search, setSearch] = useState(q);
  useEffect(() => {
    if (search.trim() === q) return;
    const timer = setTimeout(() => setParam("search", search.trim() || null), 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const query = new URLSearchParams({ filter, page: String(page), ...(q ? { q } : {}) });
  const { data, error, loading, reload } = useApi<{ products: SellerProductRow[]; pagination: PageInfo }>(
    `/seller/products?${query}`,
  );

  const [toDelete, setToDelete] = useState<SellerProductRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);

  async function confirmDelete() {
    if (!toDelete) return;
    setDeleting(true);
    try {
      const result = await api<{ deleted: boolean; hidden: boolean }>(`/seller/products/${toDelete.id}`, { method: "DELETE" });
      setNotice({
        type: "success",
        text: result.deleted
          ? `"${toDelete.title}" was deleted.`
          : `"${toDelete.title}" has orders, so it was hidden from the shop instead of deleted. Order history stays intact.`,
      });
      setToDelete(null);
      reload();
    } catch (err) {
      setNotice({ type: "error", text: err instanceof ApiError ? err.message : "Could not delete the product." });
      setToDelete(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">My products</h1>
          {data && (
            <p className="text-sm text-zinc-500">
              {data.pagination.total} {data.pagination.total === 1 ? "product" : "products"}
            </p>
          )}
        </div>
        <Link
          href="/seller/products/new"
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          <PackagePlus className="h-4 w-4" /> Add product
        </Link>
      </div>

      {/* Search + filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="relative flex-1">
          <span className="sr-only">Search my products</span>
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, model or SKU"
            className="w-full rounded-lg border border-zinc-300 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </label>
        <div className="flex gap-1 overflow-x-auto rounded-lg bg-zinc-100 p-1" role="group" aria-label="Filter products">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              onClick={() => setParam("filter", f.value === "all" ? null : f.value)}
              aria-pressed={filter === f.value}
              className={`shrink-0 rounded-md px-3 py-1.5 text-sm font-medium ${
                filter === f.value ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-600 hover:text-zinc-900"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {notice && <Alert type={notice.type}>{notice.text}</Alert>}
      {error && (
        <div className="space-y-3">
          <Alert type="error">{error}</Alert>
          <Button variant="secondary" onClick={reload}>
            Try again
          </Button>
        </div>
      )}

      {!data && !error && <div className="h-64 animate-pulse rounded-2xl bg-zinc-100" />}

      {data && data.products.length === 0 && (
        <div className="rounded-2xl border border-dashed border-zinc-300 p-10 text-center text-sm text-zinc-500">
          {q || filter !== "all" ? "No products match. Try another search or filter." : "You have no products yet."}
        </div>
      )}

      {data && data.products.length > 0 && (
        <ul className={`divide-y divide-zinc-100 rounded-2xl border border-zinc-200 bg-white ${loading ? "opacity-60" : ""}`}>
          {data.products.map((p) => (
            <li key={p.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-zinc-200 bg-white">
                  {p.image && <Image src={p.image} alt="" fill sizes="56px" className="object-contain" />}
                </div>
                <div className="min-w-0">
                  <Link href={`/seller/products/${p.id}/edit`} className="line-clamp-1 font-medium text-zinc-900 hover:text-blue-600">
                    {p.title}
                  </Link>
                  <p className="text-xs text-zinc-500">
                    {p.brand} · {p.category} · {p.variantCount} {p.variantCount === 1 ? "variant" : "variants"}
                  </p>
                  <div className="mt-1 flex flex-wrap gap-1.5 text-xs">
                    {!p.isActive && <span className="rounded-full bg-zinc-200 px-2 py-0.5 font-semibold text-zinc-700">Hidden</span>}
                    {p.outOfStockVariants > 0 && (
                      <span className="rounded-full bg-red-100 px-2 py-0.5 font-semibold text-red-700">
                        {p.outOfStockVariants} out of stock
                      </span>
                    )}
                    {p.lowStockVariants > 0 && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-800">
                        {p.lowStockVariants} low stock
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 sm:justify-end">
                <div className="text-right text-sm">
                  <p className="font-semibold text-zinc-900">
                    {formatPrice(p.minPrice)}
                    {p.maxPrice !== p.minPrice && ` – ${formatPrice(p.maxPrice)}`}
                  </p>
                  <p className="text-xs text-zinc-500">{p.totalStock} in stock</p>
                </div>
                <div className="flex gap-1">
                  {p.isActive && (
                    <Link
                      href={`/products/${p.slug}`}
                      className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
                      title="View in shop"
                      aria-label={`View ${p.title} in the shop`}
                    >
                      <ExternalLink className="h-4 w-4" />
                    </Link>
                  )}
                  <Link
                    href={`/seller/products/${p.id}/edit`}
                    className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100 hover:text-blue-600"
                    title="Edit"
                    aria-label={`Edit ${p.title}`}
                  >
                    <Pencil className="h-4 w-4" />
                  </Link>
                  <button
                    onClick={() => setToDelete(p)}
                    className="rounded-lg p-2 text-zinc-500 hover:bg-red-50 hover:text-red-600"
                    title="Delete"
                    aria-label={`Delete ${p.title}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {data && data.pagination.totalPages > 1 && (
        <Pagination page={data.pagination.page} totalPages={data.pagination.totalPages} onPage={(n) => setParam("page", String(n))} />
      )}

      {toDelete && (
        <ConfirmDialog
          title="Delete this product?"
          confirmLabel="Delete product"
          loading={deleting}
          onConfirm={confirmDelete}
          onCancel={() => setToDelete(null)}
        >
          <strong>{toDelete.title}</strong> and all its variants and images will be removed. This can&apos;t be undone. If
          the product was ever ordered, it is hidden from the shop instead.
        </ConfirmDialog>
      )}
    </div>
  );
}
