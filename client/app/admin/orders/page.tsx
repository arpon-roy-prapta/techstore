"use client";

// Every order on the platform, for the admin.
import { Suspense } from "react";
import Link from "next/link";
import RequireRole from "@/components/RequireRole";
import OrderList from "@/components/orders/OrderList";
import { Spinner } from "@/components/ui";

export default function AdminOrdersPage() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8">
      <title>All orders | TechStore Admin</title>
      <Link href="/admin" className="text-sm text-blue-600 hover:underline">
        ‹ Admin dashboard
      </Link>
      <h1 className="mb-4 mt-1 text-2xl font-bold text-zinc-900">All orders</h1>
      <Suspense fallback={<Spinner />}>
        <RequireRole roles={["ADMIN"]}>
          {() => <OrderList apiPath="/admin/orders" linkBase="/admin/orders" view="admin" />}
        </RequireRole>
      </Suspense>
    </div>
  );
}
