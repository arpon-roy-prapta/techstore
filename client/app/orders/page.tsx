"use client";

// "My orders": the customer's order history with status badges.
import { Suspense } from "react";
import RequireRole from "@/components/RequireRole";
import OrderList from "@/components/orders/OrderList";
import { Spinner } from "@/components/ui";

export default function MyOrdersPage() {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8">
      <title>My orders | TechStore</title>
      <h1 className="mb-4 text-2xl font-bold text-zinc-900">My orders</h1>
      <Suspense fallback={<Spinner />}>
        <RequireRole roles={["CUSTOMER", "SELLER"]}>
          {() => <OrderList apiPath="/orders" linkBase="/orders" view="customer" />}
        </RequireRole>
      </Suspense>
    </div>
  );
}
