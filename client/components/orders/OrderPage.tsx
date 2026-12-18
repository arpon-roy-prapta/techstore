"use client";

// Loads one order and shows it. Used by the customer, seller and admin
// order pages; `renderActions` adds the cancel button or the status form.
import { useState } from "react";
import { useParams } from "next/navigation";
import { useApi } from "@/lib/useApi";
import type { OrderDetail } from "@/lib/types";
import { Alert, Spinner } from "@/components/ui";
import OrderDetailView from "./OrderDetailView";

type Props = {
  apiBase: string; // "/orders", "/seller/orders" or "/admin/orders"
  view: "customer" | "seller" | "admin";
  backHref: string;
  backLabel: string;
  renderActions?: (order: OrderDetail, onUpdated: (o: OrderDetail) => void) => React.ReactNode;
};

export default function OrderPage({ apiBase, view, backHref, backLabel, renderActions }: Props) {
  const { id } = useParams<{ id: string }>();
  const { data, error } = useApi<{ order: OrderDetail }>(`${apiBase}/${id}`);
  const [updated, setUpdated] = useState<OrderDetail | null>(null); // after a status change

  const order = updated ?? data?.order;

  if (error) {
    return (
      <div className="py-10">
        <Alert type="error">{error}</Alert>
      </div>
    );
  }
  if (!order) {
    return (
      <div className="flex justify-center py-24">
        <Spinner />
      </div>
    );
  }

  return (
    <OrderDetailView
      order={order}
      view={view}
      backHref={backHref}
      backLabel={backLabel}
      actions={renderActions?.(order, setUpdated)}
    />
  );
}
