import Image from "next/image";
import Link from "next/link";
import type { ProductCard as Product } from "@/lib/types";
import { formatPrice } from "@/lib/format";
import Rating from "./Rating";

// Stock badge: out of stock / only a few left / in stock
function StockBadge({ stock }: { stock: number }) {
  if (stock === 0) return <span className="text-xs font-medium text-red-600">Out of stock</span>;
  if (stock <= 5) return <span className="text-xs font-medium text-amber-600">Only {stock} left</span>;
  return <span className="text-xs font-medium text-green-700">In stock</span>;
}

// One product in a grid: image, brand, title, rating, price and stock
export default function ProductCard({ product, priority = false }: { product: Product; priority?: boolean }) {
  const onSale = product.salePrice !== null;

  return (
    <Link
      href={`/products/${product.slug}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white transition hover:-translate-y-0.5 hover:shadow-lg"
    >
      <div className="relative aspect-square bg-zinc-100">
        {product.image && (
          <Image
            src={product.image}
            alt={product.imageAlt}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className={`object-cover transition group-hover:scale-105 ${product.stock === 0 ? "opacity-50" : ""}`}
            // The first cards on screen load straight away; the rest wait until the user scrolls near them
            loading={priority ? "eager" : "lazy"}
          />
        )}
        {product.discountPercent > 0 && (
          <span className="absolute left-2 top-2 rounded-full bg-red-600 px-2 py-0.5 text-xs font-bold text-white">
            -{product.discountPercent}%
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-1.5 p-3 sm:p-4">
        <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">{product.brand}</p>
        <h3 className="line-clamp-2 text-sm font-medium text-zinc-900 group-hover:text-blue-600">{product.title}</h3>
        {product.reviewCount > 0 ? (
          <Rating value={product.rating} count={product.reviewCount} />
        ) : (
          <span className="text-xs text-zinc-400">No reviews yet</span>
        )}
        <div className="mt-auto flex flex-wrap items-baseline gap-x-2 pt-1">
          {product.hasVariants && <span className="text-xs text-zinc-500">From</span>}
          <span className={`text-base font-bold ${onSale ? "text-red-600" : "text-zinc-900"}`}>
            {formatPrice(product.salePrice ?? product.price)}
          </span>
          {onSale && <span className="text-xs text-zinc-400 line-through">{formatPrice(product.price)}</span>}
        </div>
        <StockBadge stock={product.stock} />
      </div>
    </Link>
  );
}

// Grey placeholder shown while products load
export function ProductCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
      <div className="aspect-square animate-pulse bg-zinc-100" />
      <div className="space-y-2 p-4">
        <div className="h-3 w-1/3 animate-pulse rounded bg-zinc-100" />
        <div className="h-4 w-full animate-pulse rounded bg-zinc-100" />
        <div className="h-4 w-2/3 animate-pulse rounded bg-zinc-100" />
        <div className="h-5 w-1/2 animate-pulse rounded bg-zinc-100" />
      </div>
    </div>
  );
}
