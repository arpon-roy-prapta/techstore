"use client";

// Admin: manage the catalog structure (categories and brands).
import { Suspense } from "react";
import Link from "next/link";
import RequireRole from "@/components/RequireRole";
import CategoriesManager from "@/components/admin/CategoriesManager";
import BrandsManager from "@/components/admin/BrandsManager";
import { Spinner } from "@/components/ui";

export default function AdminCatalogPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8">
      <title>Categories & brands | TechStore Admin</title>
      <Link href="/admin" className="text-sm text-blue-600 hover:underline">
        ‹ Admin dashboard
      </Link>
      <h1 className="mb-4 mt-1 text-2xl font-bold text-zinc-900">Categories & brands</h1>
      <Suspense fallback={<Spinner />}>
        <RequireRole roles={["ADMIN"]}>
          {() => (
            <div className="grid items-start gap-4 lg:grid-cols-[3fr_2fr]">
              <CategoriesManager />
              <BrandsManager />
            </div>
          )}
        </RequireRole>
      </Suspense>
    </div>
  );
}