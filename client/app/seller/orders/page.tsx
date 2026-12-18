"use client";

// Orders for this seller's shop. (The seller layout already checks the role
// and wraps the page in Suspense.)
import OrderList from "@/components/orders/OrderList";

export default function SellerOrdersPage() {
  return (
    <div className="space-y-4">
      <title>Orders | TechStore Seller</title>
      <div>
        <h1 className="text-2xl font-bold text-zinc-900">Orders</h1>
        <p className="text-sm text-zinc-500">Confirm, pack and ship new orders. Customers see each update.</p>
      </div>
      <OrderList apiPath="/seller/orders" linkBase="/seller/orders" view="seller" />
    </div>
  );
}
