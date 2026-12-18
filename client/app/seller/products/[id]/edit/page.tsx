"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ChevronLeft, ExternalLink } from "lucide-react";
import { useApi } from "@/lib/useApi";
import type { SellerFormOptions, SellerProduct } from "@/lib/types";
import ProductForm from "@/components/seller/ProductForm";
import { Alert } from "@/components/ui";

// /seller/products/:id/edit  (the seller layout's Suspense covers useParams)
export default function EditProductPage() {
  const { id } = useParams<{ id: string }>();
  const { data: options, error: optionsError } = useApi<SellerFormOptions>("/seller/form-options");
  const { data, error } = useApi<{ product: SellerProduct }>(`/seller/products/${id}`);
  const product = data?.product.id === id ? data.product : undefined;

  return (
    <div className="space-y-4">
      <Link href="/seller/products" className="inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-blue-600">
        <ChevronLeft className="h-4 w-4" /> My products
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold text-zinc-900">Edit product</h1>
        {product?.isActive && (
          <Link href={`/products/${product.slug}`} className="inline-flex items-center gap-1 text-sm text-blue-600 hover:underline">
            View in shop <ExternalLink className="h-4 w-4" />
          </Link>
        )}
      </div>
      {(error || optionsError) && <Alert type="error">{error ?? optionsError}</Alert>}
      {(!options || !product) && !error && !optionsError && <div className="h-96 animate-pulse rounded-2xl bg-zinc-100" />}
      {/* key: start a fresh form if another product is opened */}
      {options && product && <ProductForm key={product.id} options={options} product={product} />}
    </div>
  );
}
