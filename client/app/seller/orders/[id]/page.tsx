"use client";

// One order for this seller's shop, with the status update form.
import OrderPage from "@/components/orders/OrderPage";
import StatusUpdateForm from "@/components/orders/StatusUpdateForm";

export default function SellerOrderPage() {
  return (
    <OrderPage
      apiBase="/seller/orders"
      view="seller"
      backHref="/seller/orders"
      backLabel="Orders"
      renderActions={(order, onUpdated) => (
        <StatusUpdateForm order={order} apiPath={`/seller/orders/${order.id}`} onUpdated={onUpdated} />
      )}
    />
  );
}
