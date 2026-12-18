"use client";

// Navbar search with live suggestions.
// Typing waits 250 ms (debounce) before asking the API, so we don't send a
// request for every key press. Arrow keys move through the suggestions,
// Enter opens the highlighted one or searches for the typed text.
import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, Tag, LayoutGrid } from "lucide-react";
import { useApi } from "@/lib/useApi";
import { formatPrice } from "@/lib/format";
import type { ProductCard } from "@/lib/types";
import { useClickOutside } from "./useClickOutside";

type Suggestions = {
  products: ProductCard[];
  brands: { name: string; slug: string }[];
  categories: { name: string; slug: string }[];
};

export default function SearchBox({ onSearch }: { onSearch?: () => void }) {
  const router = useRouter();
  const urlQuery = useSearchParams().get("q") ?? "";
  const [query, setQuery] = useState(urlQuery);
  const [debounced, setDebounced] = useState(urlQuery);
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(-1); // index of the highlighted product

  const close = useCallback(() => setOpen(false), []);
  const ref = useClickOutside<HTMLDivElement>(open, close);

  // Wait until the user stops typing for 250 ms
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(query.trim()), 250);
    return () => clearTimeout(timer);
  }, [query]);

  const { data, loading } = useApi<Suggestions>(
    debounced.length >= 2 ? `/products/suggest?q=${encodeURIComponent(debounced)}` : null,
  );
  const suggestions = debounced.length >= 2 ? data : undefined;
  const products = suggestions?.products ?? [];

  function go(href: string) {
    setOpen(false);
    setHighlight(-1);
    router.push(href);
    onSearch?.();
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (highlight >= 0 && products[highlight]) return go(`/products/${products[highlight].slug}`);
    const q = query.trim();
    go(q ? `/products?q=${encodeURIComponent(q)}` : "/products");
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (!products.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setHighlight((h) => (h + 1) % products.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlight((h) => (h <= 0 ? products.length - 1 : h - 1));
    }
  }

  const showDropdown = open && debounced.length >= 2 && query.trim().length >= 2;
  const empty = suggestions && !products.length && !suggestions.brands.length && !suggestions.categories.length;

  return (
    <div ref={ref} className="relative w-full">
      <form onSubmit={submit} role="search">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            setHighlight(-1);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder="Search phones, laptops, GPUs..."
          aria-label="Search products"
          role="combobox"
          aria-controls="search-suggestions"
          aria-expanded={showDropdown}
          aria-autocomplete="list"
          className="w-full rounded-full border border-zinc-300 bg-zinc-50 py-2 pl-9 pr-4 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100"
        />
      </form>

      {showDropdown && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xl">
          {!suggestions && loading && <p className="px-4 py-3 text-sm text-zinc-500">Searching…</p>}
          {empty && <p className="px-4 py-3 text-sm text-zinc-500">No matches for &ldquo;{debounced}&rdquo;</p>}

          {/* Brand and category shortcuts */}
          {suggestions && (suggestions.brands.length > 0 || suggestions.categories.length > 0) && (
            <div className="flex flex-wrap gap-2 border-b border-zinc-100 px-4 py-3">
              {suggestions.categories.map((c) => (
                <button
                  key={c.slug}
                  onClick={() => go(`/products?category=${c.slug}`)}
                  className="flex items-center gap-1 rounded-full bg-zinc-100 px-3 py-1 text-xs font-medium text-zinc-700 hover:bg-blue-50 hover:text-blue-700"
                >
                  <LayoutGrid className="h-3 w-3" /> {c.name}
                </button>
              ))}
              {suggestions.brands.map((b) => (
                <button
                  key={b.slug}
                  onClick={() => go(`/products?brand=${b.slug}`)}
                  className="flex items-center gap-1 rounded-full bg-zinc-100 px-3 py-1 text-xs font-medium text-zinc-700 hover:bg-blue-50 hover:text-blue-700"
                >
                  <Tag className="h-3 w-3" /> {b.name}
                </button>
              ))}
            </div>
          )}

          {/* Matching products */}
          <ul role="listbox" id="search-suggestions">
            {products.map((p, i) => (
              <li key={p.id} role="option" aria-selected={i === highlight}>
                <Link
                  href={`/products/${p.slug}`}
                  onClick={() => go(`/products/${p.slug}`)}
                  onMouseEnter={() => setHighlight(i)}
                  className={`flex items-center gap-3 px-4 py-2 ${i === highlight ? "bg-blue-50" : ""}`}
                >
                  <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-zinc-100">
                    {p.image && <Image src={p.image} alt="" fill sizes="40px" className="object-cover" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-zinc-900">{p.title}</p>
                    <p className="text-xs text-zinc-500">{p.brand}</p>
                  </div>
                  <span className="text-sm font-semibold text-zinc-900">{formatPrice(p.salePrice ?? p.price)}</span>
                </Link>
              </li>
            ))}
          </ul>

          {products.length > 0 && (
            <button
              onClick={() => go(`/products?q=${encodeURIComponent(query.trim())}`)}
              className="w-full border-t border-zinc-100 px-4 py-2.5 text-left text-sm font-medium text-blue-600 hover:bg-zinc-50"
            >
              See all results for &ldquo;{query.trim()}&rdquo;
            </button>
          )}
        </div>
      )}
    </div>
  );
}
