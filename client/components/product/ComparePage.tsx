"use client";

// Compare page: up to 3 products side by side.
// The products are in the URL (/compare?products=a,b,c) so a comparison can be
// shared. Without the parameter, the page uses the compare list saved in the browser.
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { GitCompareArrows, X } from "lucide-react";
import { useApi } from "@/lib/useApi";
import { formatPrice } from "@/lib/format";
import { MAX_COMPARE, removeFromCompare, useCompareList } from "@/lib/compare";
import type { CompareData } from "@/lib/types";
import Rating from "./Rating";
import { Alert } from "@/components/ui";

export default function ComparePage() {
  const router = useRouter();
  const params = useSearchParams();
  const saved = useCompareList();
  const [onlyDifferences, setOnlyDifferences] = useState(false);

  const fromUrl = params.get("products");
  const slugs = (fromUrl ? fromUrl.split(",") : saved.map((i) => i.slug)).filter(Boolean).slice(0, MAX_COMPARE);
  const { data, error, loading } = useApi<CompareData>(
    slugs.length ? `/products/compare?slugs=${encodeURIComponent(slugs.join(","))}` : null,
  );

  function remove(slug: string) {
    removeFromCompare(slug);
    const rest = slugs.filter((s) => s !== slug);
    router.replace(rest.length ? `/compare?products=${rest.join(",")}` : "/compare", { scroll: false });
  }

  if (slugs.length === 0) {
    return (
      <div className="mx-auto flex w-full max-w-lg flex-col items-center gap-3 px-4 py-20 text-center">
        <GitCompareArrows className="h-12 w-12 text-blue-600" />
        <h1 className="text-2xl font-bold text-zinc-900">Nothing to compare yet</h1>
        <p className="text-zinc-500">
          Open a product and click <strong>Add to compare</strong>. You can compare up to 3 products from the same
          category.
        </p>
        <Link href="/products" className="mt-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white">
          Browse products
        </Link>
      </div>
    );
  }

  const rows = data ? (onlyDifferences ? data.rows.filter((r) => r.different) : data.rows) : [];
  const columns = data?.products.length ?? slugs.length;

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">Compare {data?.category.name ?? "products"}</h1>
          <p className="text-sm text-zinc-500">
            Rows where the products differ are highlighted.
            {data && data.products.length < MAX_COMPARE && (
              <>
                {" "}
                <Link href={`/products?category=${data.category.slug}`} className="text-blue-600 hover:underline">
                  Add another {data.category.name.toLowerCase()} product
                </Link>
              </>
            )}
          </p>
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-zinc-700">
          <input
            type="checkbox"
            checked={onlyDifferences}
            onChange={(e) => setOnlyDifferences(e.target.checked)}
            className="h-4 w-4 accent-blue-600"
          />
          Show only differences
        </label>
      </div>

      {error && <Alert type="error">{error}</Alert>}
      {!data && !error && <div className="h-96 animate-pulse rounded-2xl bg-zinc-100" />}

      {data && (
        // On small screens the table scrolls sideways; the first column stays in place
        <div className={`overflow-x-auto rounded-2xl border border-zinc-200 bg-white ${loading ? "opacity-60" : ""}`}>
          <table className="w-full min-w-[560px] table-fixed text-sm">
            <colgroup>
              <col className="w-28 sm:w-48" />
              {data.products.map((p) => (
                <col key={p.slug} />
              ))}
            </colgroup>
            <thead>
              <tr className="border-b border-zinc-200 align-top">
                <th className="sticky left-0 bg-white p-4 text-left text-xs font-medium uppercase text-zinc-500">
                  {columns} of {MAX_COMPARE}
                </th>
                {data.products.map((p) => (
                  <th key={p.slug} className="relative p-4 text-left font-normal">
                    <button
                      onClick={() => remove(p.slug)}
                      className="absolute right-2 top-2 rounded-full p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
                      aria-label={`Remove ${p.title}`}
                    >
                      <X className="h-4 w-4" />
                    </button>
                    <Link href={`/products/${p.slug}`} className="group block">
                      <div className="relative mb-3 aspect-square w-full max-w-[160px] overflow-hidden rounded-xl bg-zinc-50">
                        {p.image && <Image src={p.image} alt={p.title} fill sizes="160px" className="object-contain" />}
                      </div>
                      <p className="line-clamp-2 font-semibold text-zinc-900 group-hover:text-blue-600">{p.title}</p>
                    </Link>
                    <p className="mt-2">
                      {p.hasVariants && <span className="text-xs text-zinc-500">From </span>}
                      <span className={`text-base font-bold ${p.salePrice ? "text-red-600" : "text-zinc-900"}`}>
                        {formatPrice(p.salePrice ?? p.price)}
                      </span>
                      {p.salePrice && (
                        <span className="ml-1.5 text-xs text-zinc-400 line-through">{formatPrice(p.price)}</span>
                      )}
                    </p>
                    <div className="mt-1 flex items-center gap-1">
                      <Rating value={p.rating} count={p.reviewCount} />
                    </div>
                    <p className={`mt-1 text-xs font-medium ${p.stock > 0 ? "text-green-700" : "text-red-600"}`}>
                      {p.stock > 0 ? "In stock" : "Out of stock"}
                    </p>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.label} className={`border-b border-zinc-100 last:border-0 ${row.different ? "bg-amber-50" : ""}`}>
                  <th
                    scope="row"
                    className={`sticky left-0 p-3 text-left font-medium text-zinc-600 ${
                      row.different ? "border-l-4 border-amber-400 bg-amber-50" : "border-l-4 border-transparent bg-white"
                    }`}
                  >
                    {row.label}
                  </th>
                  {row.values.map((value, i) => (
                    <td key={i} className={`p-3 ${row.different ? "font-semibold text-zinc-900" : "text-zinc-700"}`}>
                      {value ?? <span className="text-zinc-400">-</span>}
                    </td>
                  ))}
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={columns + 1} className="p-6 text-center text-zinc-500">
                    These products have the same values in every row.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
