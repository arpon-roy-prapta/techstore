"use client";

// Catalog page: /products?category=...&q=...&brand=...&sort=...&page=...
// Handles category pages, search results and "all products".
// Everything the user picks is stored in the URL (see lib/catalogUrl.ts).
import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronRight, SearchX, SlidersHorizontal } from "lucide-react";
import { useApi } from "@/lib/useApi";
import type { FilterOptions, Pagination as PaginationInfo, ProductCard as Product } from "@/lib/types";
import { SORT_OPTIONS, clearFilters, countActiveFilters, withParam } from "@/lib/catalogUrl";
import ProductCard, { ProductCardSkeleton } from "@/components/product/ProductCard";
import FilterPanel from "@/components/catalog/FilterPanel";
import FilterDrawer from "@/components/catalog/FilterDrawer";
import ActiveFilters from "@/components/catalog/ActiveFilters";
import Pagination from "@/components/catalog/Pagination";
import { Alert, Button } from "@/components/ui";

type ProductList = { products: Product[]; pagination: PaginationInfo };

function Catalog() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const params = new URLSearchParams(searchParams.toString());
  const [drawerOpen, setDrawerOpen] = useState(false);

  const category = params.get("category");
  const q = params.get("q");

  // Products depend on every param; filter options only on category + search
  const optionsQuery = new URLSearchParams();
  if (category) optionsQuery.set("category", category);
  if (q) optionsQuery.set("q", q);

  const list = useApi<ProductList>(`/products?${params.toString()}`);
  const options = useApi<FilterOptions>(`/products/filters?${optionsQuery.toString()}`);

  // Change the URL; the data reloads because the path above changes
  function update(next: URLSearchParams, scrollTop = false) {
    router.push(`/products${next.size ? `?${next.toString()}` : ""}`, { scroll: scrollTop });
  }

  const info = options.data;
  const title = info?.category?.name ?? (q ? `Results for "${q}"` : "All products");
  const total = list.data?.pagination.total ?? null;
  const activeCount = countActiveFilters(params);

  if (options.error && !list.data) {
    return (
      <div className="mx-auto w-full max-w-7xl px-4 py-10">
        <Alert type="error">{options.error}</Alert>
        <Link href="/products" className="mt-4 inline-block text-sm font-medium text-blue-600 hover:underline">
          See all products
        </Link>
      </div>
    );
  }

  const filterPanel = info ? <FilterPanel options={info} params={params} onChange={(next) => update(next)} /> : null;

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:py-8">
      {/* Breadcrumb */}
      <nav className="mb-3 flex flex-wrap items-center gap-1 text-xs text-zinc-500" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-blue-600">
          Home
        </Link>
        <ChevronRight className="h-3 w-3" />
        <Link href="/products" className="hover:text-blue-600">
          Products
        </Link>
        {info?.category?.parent && (
          <>
            <ChevronRight className="h-3 w-3" />
            <Link href={`/products?category=${info.category.parent.slug}`} className="hover:text-blue-600">
              {info.category.parent.name}
            </Link>
          </>
        )}
        {info?.category && (
          <>
            <ChevronRight className="h-3 w-3" />
            <span className="text-zinc-800">{info.category.name}</span>
          </>
        )}
      </nav>

      {/* Title, result count and subcategory shortcuts */}
      <div className="mb-5">
        <h1 className="text-2xl font-bold text-zinc-900 sm:text-3xl">{title}</h1>
        <p className="mt-1 text-sm text-zinc-500">
          {total === null ? "Loading…" : `${total} product${total === 1 ? "" : "s"}`}
          {info?.category?.description && ` · ${info.category.description}`}
        </p>
        {info?.category && info.category.children.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {info.category.children.map((child) => (
              <Link
                key={child.id}
                href={`/products?category=${child.slug}`}
                className="rounded-full border border-zinc-300 bg-white px-3 py-1 text-sm text-zinc-700 hover:border-blue-500 hover:text-blue-600"
              >
                {child.name}
              </Link>
            ))}
          </div>
        )}
      </div>

      <div className="flex gap-8">
        {/* Desktop sidebar */}
        <aside className="hidden w-64 shrink-0 lg:block">
          <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pr-2">
            {filterPanel ?? <div className="h-96 animate-pulse rounded-2xl bg-zinc-100" />}
          </div>
        </aside>

        <section className="min-w-0 flex-1">
          {/* Toolbar: filters button (mobile) and sort */}
          <div className="mb-4 flex items-center justify-between gap-3">
            <button
              onClick={() => setDrawerOpen(true)}
              className="flex items-center gap-2 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm font-medium text-zinc-700 lg:hidden"
            >
              <SlidersHorizontal className="h-4 w-4" /> Filters {activeCount > 0 && `(${activeCount})`}
            </button>
            <label className="ml-auto flex items-center gap-2 text-sm text-zinc-600">
              <span className="hidden sm:inline">Sort by</span>
              <select
                value={params.get("sort") ?? "newest"}
                onChange={(e) => update(withParam(params, "sort", e.target.value === "newest" ? null : e.target.value))}
                className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-800 outline-none focus:border-blue-500"
              >
                {SORT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="mb-4">
            <ActiveFilters options={info ?? null} params={params} onChange={(next) => update(next)} />
          </div>

          {list.error && (
            <div className="space-y-3">
              <Alert type="error">{list.error}</Alert>
              <Button variant="secondary" onClick={list.reload}>
                Try again
              </Button>
            </div>
          )}

          {!list.data && !list.error && (
            <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 8 }, (_, i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </div>
          )}

          {list.data && list.data.products.length === 0 && (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-zinc-300 bg-white py-16 text-center">
              <SearchX className="h-10 w-10 text-zinc-400" />
              <p className="font-semibold text-zinc-900">No products match your filters</p>
              <p className="max-w-sm text-sm text-zinc-500">Try removing a filter or searching for something else.</p>
              {activeCount > 0 && (
                <Button variant="secondary" onClick={() => update(clearFilters(params))}>
                  Clear filters
                </Button>
              )}
            </div>
          )}

          {list.data && list.data.products.length > 0 && (
            <>
              {/* Faded while the next page/filter result is loading */}
              <div className={`grid grid-cols-2 gap-3 transition-opacity sm:gap-4 md:grid-cols-3 xl:grid-cols-4 ${list.loading ? "opacity-50" : ""}`}>
                {list.data.products.map((p, i) => (
                  <ProductCard key={p.id} product={p} priority={i < 4} />
                ))}
              </div>
              <div className="mt-8">
                <Pagination
                  page={list.data.pagination.page}
                  totalPages={list.data.pagination.totalPages}
                  onPage={(page) => update(withParam(params, "page", page > 1 ? String(page) : null), true)}
                />
              </div>
            </>
          )}
        </section>
      </div>

      <FilterDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} resultCount={total}>
        {filterPanel}
      </FilterDrawer>
    </div>
  );
}

export default function ProductsPage() {
  // useSearchParams needs a Suspense boundary
  return (
    <Suspense>
      <Catalog />
    </Suspense>
  );
}
