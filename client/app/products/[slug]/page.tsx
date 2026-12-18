import { Suspense } from "react";
import ProductView from "@/components/product/ProductView";

// /products/:slug  -> product details. ProductView reads the slug from the URL,
// so it sits inside Suspense (needed by Next.js for URL-based hooks).
export default function ProductPage() {
  return (
    <Suspense fallback={<div className="flex-1" />}>
      <ProductView />
    </Suspense>
  );
}
