"use client";

// One order, for the admin: full details plus the status update form.
import { Suspense } from "react";
import RequireRole from "@/components/RequireRole";
import OrderPage from "@/components/orders/OrderPage";
import StatusUpdateForm from "@/components/orders/StatusUpdateForm";
import { Spinner } from "@/components/ui";

export default function AdminOrderPage() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8">
      <Suspense fallback={<Spinner />}>
        <RequireRole roles={["ADMIN"]}>
          {() => (
            <OrderPage
              apiBase="/admin/orders"
              view="admin"
              backHref="/admin/orders"
              backLabel="All orders"
              renderActions={(order, onUpdated) => (
                <StatusUpdateForm order={order} apiPath={`/admin/orders/${order.id}`} onUpdated={onUpdated} />
              )}
            />
          )}
        </RequireRole>
      </Suspense>
    </div>
  );
}
