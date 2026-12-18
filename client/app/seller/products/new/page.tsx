"use client";

import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { useApi } from "@/lib/useApi";
import type { SellerFormOptions } from "@/lib/types";
import ProductForm from "@/components/seller/ProductForm";
import { Alert } from "@/components/ui";

// /seller/products/new
export default function NewProductPage() {
  const { data: options, error } = useApi<SellerFormOptions>("/seller/form-options");

  return (
    <div className="space-y-4">
      <Link href="/seller/products" className="inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-blue-600">
        <ChevronLeft className="h-4 w-4" /> My products
      </Link>
      <h1 className="text-2xl font-bold text-zinc-900">Add a product</h1>
      {error && <Alert type="error">{error}</Alert>}
      {!options && !error && <div className="h-96 animate-pulse rounded-2xl bg-zinc-100" />}
      {options && <ProductForm options={options} />}
    </div>
  );
}
