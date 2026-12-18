"use client";

// The product page. Loads GET /api/products/:slug and lays out the gallery,
// buy box, description, specifications, reviews and related products.
import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ChevronRight, ShieldCheck, Store } from "lucide-react";
import { useApi } from "@/lib/useApi";
import type { ProductPageData, Variant } from "@/lib/types";
import ImageGallery from "./ImageGallery";
import VariantPicker from "./VariantPicker";
import PurchasePanel from "./PurchasePanel";
import SpecTable from "./SpecTable";
import ReviewsSection from "./ReviewsSection";
import Rating from "./Rating";
import { ProductRow, SectionHeader } from "@/components/home/Sections";
import { Alert, Button } from "@/components/ui";

function warrantyText(months: number) {
  if (months === 0) return "No warranty";
  if (months % 12 === 0) return `${months / 12} year${months > 12 ? "s" : ""} official warranty`;
  return `${months} months official warranty`;
}

export default function ProductView() {
  const { slug } = useParams<{ slug: string }>();
  const { data, error, reload } = useApi<ProductPageData>(`/products/${slug}`);
  // Remember the chosen variant per product (so it resets when another product opens)
  const [choice, setChoice] = useState<{ slug: string; variantId: string } | null>(null);

  if (error) {
    return (
      <div className="mx-auto w-full max-w-lg space-y-4 px-4 py-16 text-center">
        <Alert type="error">{error}</Alert>
        <div className="flex justify-center gap-2">
          <Button variant="secondary" onClick={reload}>
            Try again
          </Button>
          <Link href="/products" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white">
            Browse products
          </Link>
        </div>
      </div>
    );
  }

  // Show the skeleton until this product's data arrives (not the previous product's)
  if (!data || data.product.slug !== slug) return <ProductSkeleton />;

  const { product, ratingBreakdown, related } = data;
  const variant: Variant =
    product.variants.find((v) => choice?.slug === slug && v.id === choice.variantId) ?? product.variants[0];
  const parent = product.category.parent;

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6">
      <title>{`${product.title} | TechStore`}</title>

      {/* Breadcrumb */}
      <nav className="mb-4 flex flex-wrap items-center gap-1 text-sm text-zinc-500" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-blue-600">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        {parent && (
          <>
            <Link href={`/products?category=${parent.slug}`} className="hover:text-blue-600">
              {parent.name}
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
          </>
        )}
        <Link href={`/products?category=${product.category.slug}`} className="hover:text-blue-600">
          {product.category.name}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="line-clamp-1 text-zinc-700">{product.title}</span>
      </nav>

      {/* Top: gallery + buy box */}
      <div className="grid gap-8 lg:grid-cols-2">
        <ImageGallery images={product.images} title={product.title} />

        <div className="space-y-5">
          <div>
            <Link
              href={`/products?brand=${product.brand.slug}`}
              className="text-sm font-semibold uppercase tracking-wide text-blue-600 hover:underline"
            >
              {product.brand.name}
            </Link>
            <h1 className="mt-1 text-2xl font-bold text-zinc-900 sm:text-3xl">{product.title}</h1>
            <p className="mt-1 text-sm text-zinc-500">Model: {product.model}</p>
            <a href="#reviews" className="mt-2 flex w-fit items-center gap-2 hover:underline">
              <Rating value={product.rating} size="md" />
              <span className="text-sm text-zinc-600">
                {product.reviewCount ? `${product.rating.toFixed(1)} (${product.reviewCount} reviews)` : "No reviews yet"}
              </span>
            </a>
          </div>

          <div className="flex flex-wrap gap-2 text-sm">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-green-50 px-3 py-1 font-medium text-green-700">
              <ShieldCheck className="h-4 w-4" /> {warrantyText(product.warrantyMonths)}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-zinc-100 px-3 py-1 text-zinc-700">
              <Store className="h-4 w-4" /> Sold by <span className="font-semibold">{product.seller.storeName}</span>
            </span>
          </div>

          <VariantPicker
            variants={product.variants}
            selected={variant}
            onSelect={(v) => setChoice({ slug, variantId: v.id })}
          />

          <PurchasePanel product={product} variant={variant} />
        </div>
      </div>

      {/* Description + specifications */}
      <div className="mt-12 grid gap-8 lg:grid-cols-2">
        <section>
          <h2 className="mb-3 text-xl font-bold text-zinc-900">Description</h2>
          <p className="whitespace-pre-line leading-relaxed text-zinc-700">{product.description}</p>
        </section>
        <section>
          <h2 className="mb-3 text-xl font-bold text-zinc-900">Specifications</h2>
          <SpecTable specs={product.specs} />
        </section>
      </div>

      {/* Reviews */}
      <section id="reviews" className="mt-12 scroll-mt-24">
        <h2 className="mb-4 text-xl font-bold text-zinc-900">Customer reviews</h2>
        <ReviewsSection
          slug={product.slug}
          rating={product.rating}
          reviewCount={product.reviewCount}
          breakdown={ratingBreakdown}
        />
      </section>

      {/* Related products */}
      {related.length > 0 && (
        <section className="mt-12">
          <SectionHeader
            title="Related products"
            subtitle={`More from ${product.category.name}`}
            href={`/products?category=${product.category.slug}`}
          />
          <ProductRow products={related} />
        </section>
      )}
    </div>
  );
}

function ProductSkeleton() {
  return (
    <div className="mx-auto grid w-full max-w-7xl animate-pulse gap-8 px-4 py-10 lg:grid-cols-2">
      <div className="aspect-square rounded-2xl bg-zinc-100" />
      <div className="space-y-4">
        <div className="h-4 w-24 rounded bg-zinc-100" />
        <div className="h-8 w-3/4 rounded bg-zinc-100" />
        <div className="h-4 w-1/3 rounded bg-zinc-100" />
        <div className="h-10 w-40 rounded bg-zinc-100" />
        <div className="h-12 rounded bg-zinc-100" />
      </div>
    </div>
  );
}
