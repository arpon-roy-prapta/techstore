"use client";

// Small bar at the bottom of every page while the compare list has products.
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { GitCompareArrows, X } from "lucide-react";
import {
  clearCompare,
  MAX_COMPARE,
  removeFromCompare,
  useCompareList,
} from "@/lib/compare";

export default function CompareBar() {
  const items = useCompareList();
  const pathname = usePathname();
  // Not shown on the compare page itself, during checkout, in chat, or in the seller / admin areas
  const hidden = ["/compare", "/checkout", "/messages", "/seller", "/admin"].some((p) => pathname.startsWith(p));
  if (items.length === 0 || hidden) return null;

  return (
    <>
      {/* Empty space so the bar never covers the end of the page */}
      <div className="h-20" aria-hidden />
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-zinc-200 bg-white/95 shadow-[0_-4px_16px_rgba(0,0,0,0.06)] backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3">
          <GitCompareArrows className="hidden h-5 w-5 shrink-0 text-blue-600 sm:block" />
          <p className="hidden text-sm text-zinc-600 md:block">
            Compare {items[0].categoryName} ({items.length}/{MAX_COMPARE})
          </p>
          <ul className="flex flex-1 gap-2 overflow-x-auto">
            {items.map((item) => (
              <li key={item.slug} className="relative shrink-0">
                <div
                  className="relative h-12 w-12 overflow-hidden rounded-lg border border-zinc-200 bg-white"
                  title={item.title}
                >
                  {item.image && (
                    <Image
                      src={item.image}
                      alt={item.title}
                      fill
                      sizes="48px"
                      className="object-contain"
                    />
                  )}
                </div>
                <button
                  onClick={() => removeFromCompare(item.slug)}
                  className="absolute -right-1.5 -top-1.5 rounded-full bg-zinc-700 p-0.5 text-white hover:bg-zinc-900"
                  aria-label={`Remove ${item.title} from compare`}
                >
                  <X className="h-3 w-3" />
                </button>
              </li>
            ))}
          </ul>
          <button
            onClick={clearCompare}
            className="text-sm text-zinc-500 hover:text-zinc-800"
          >
            Clear
          </button>
          <Link
            href={`/compare?products=${items.map((i) => i.slug).join(",")}`}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Compare{items.length > 1 ? ` ${items.length}` : ""}
          </Link>
        </div>
      </div>
    </>
  );
}
