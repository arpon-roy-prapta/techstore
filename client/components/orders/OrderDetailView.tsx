// The body of an order page: timeline, items, address, payment and history.
// Shared by the customer, seller and admin order pages. Each page passes
// its own action box (cancel button or status form) as `actions`.
import Image from "next/image";
import Link from "next/link";
import type { OrderDetail } from "@/lib/types";
import { formatPrice } from "@/lib/format";
import OrderTimeline from "./OrderTimeline";
import { OrderStatusBadge, PAYMENT_LABEL, PAYMENT_STATUS_LABEL, STATUS_LABEL, formatDate } from "./orderStatus";

type Props = {
  order: OrderDetail;
  view: "customer" | "seller" | "admin";
  backHref: string;
  backLabel: string;
  actions?: React.ReactNode;
};

export default function OrderDetailView({ order, view, backHref, backLabel, actions }: Props) {
  const a = order.address;
  const p = order.payment;

  return (
    <div className="space-y-6">
      <title>{`Order ${order.orderNumber} | TechStore`}</title>
      <div>
        <Link href={backHref} className="text-sm text-blue-600 hover:underline">
          ‹ {backLabel}
        </Link>
        <div className="mt-1 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold text-zinc-900">Order {order.orderNumber}</h1>
          <OrderStatusBadge status={order.status} />
        </div>
        <p className="text-sm text-zinc-500">
          Placed {formatDate(order.createdAt)}
          {view !== "seller" && <> · Sold by {order.seller.storeName}</>}
        </p>
      </div>

      <section className="rounded-2xl border border-zinc-200 bg-white p-5">
        <h2 className="mb-4 font-semibold text-zinc-900">Tracking</h2>
        <OrderTimeline order={order} />
      </section>

      {actions}

      <div className="grid gap-6 lg:grid-cols-[1fr_320px] lg:items-start">
        {/* Items */}
        <section className="rounded-2xl border border-zinc-200 bg-white">
          <h2 className="border-b border-zinc-100 px-5 py-3 font-semibold text-zinc-900">Items</h2>
          <ul className="divide-y divide-zinc-100">
            {order.items.map((item) => {
              const title = <span className="font-medium text-zinc-900">{item.title}</span>;
              return (
                <li key={item.id} className="flex items-center gap-3 px-5 py-3 text-sm">
                  {item.imageUrl ? (
                    <Image src={item.imageUrl} alt="" width={56} height={56} className="h-14 w-14 rounded-lg border border-zinc-100 object-contain" />
                  ) : (
                    <div className="h-14 w-14 rounded-lg bg-zinc-100" />
                  )}
                  <div className="min-w-0 flex-1">
                    {item.productSlug ? (
                      <Link href={`/products/${item.productSlug}`} className="hover:text-blue-600 hover:underline">
                        {title}
                      </Link>
                    ) : (
                      title
                    )}
                    <p className="text-xs text-zinc-500">
                      {item.variantName !== "Default" && <>{item.variantName} · </>}SKU {item.sku} · {item.quantity} ×{" "}
                      {formatPrice(item.unitPrice)}
                    </p>
                  </div>
                  <p className="font-medium text-zinc-900">{formatPrice(item.lineTotal)}</p>
                </li>
              );
            })}
          </ul>
          <dl className="space-y-1 border-t border-zinc-100 px-5 py-3 text-sm">
            <div className="flex justify-between text-zinc-600">
              <dt>Items</dt>
              <dd>{formatPrice(order.subtotal)}</dd>
            </div>
            <div className="flex justify-between text-zinc-600">
              <dt>Delivery</dt>
              <dd>{order.shippingFee > 0 ? formatPrice(order.shippingFee) : "Free"}</dd>
            </div>
            <div className="flex justify-between font-semibold text-zinc-900">
              <dt>Total</dt>
              <dd>{formatPrice(order.total)}</dd>
            </div>
          </dl>
        </section>

        <div className="space-y-4">
          {/* Delivery address */}
          <section className="rounded-2xl border border-zinc-200 bg-white p-5 text-sm">
            <h2 className="mb-2 font-semibold text-zinc-900">Delivery address</h2>
            <p className="text-zinc-800">{a.fullName}</p>
            <p className="text-zinc-600">
              {a.line1}
              {a.line2 && `, ${a.line2}`}
            </p>
            <p className="text-zinc-600">
              {a.city} {a.postalCode}
              {a.state && `, ${a.state}`}
            </p>
            <p className="text-zinc-500">{a.phone}</p>
            {view === "admin" && order.customer.email && (
              <p className="mt-2 border-t border-zinc-100 pt-2 text-zinc-500">
                Account: {order.customer.name} · {order.customer.email}
              </p>
            )}
          </section>

          {/* Payment */}
          {p && (
            <section className="rounded-2xl border border-zinc-200 bg-white p-5 text-sm">
              <h2 className="mb-2 font-semibold text-zinc-900">Payment</h2>
              <p className="text-zinc-800">{PAYMENT_LABEL[p.method]}</p>
              <p
                className={
                  p.status === "PAID" ? "font-medium text-green-700" : p.status === "REFUNDED" ? "text-blue-700" : "text-amber-700"
                }
              >
                {PAYMENT_STATUS_LABEL[p.status]}
                {p.status === "REFUNDED" && " (demo refund)"}
              </p>
              {p.transactionId && <p className="mt-1 break-all font-mono text-xs text-zinc-400">{p.transactionId}</p>}
              {view === "customer" && (
                <a
                  href={`/api/checkout/${order.checkoutId}/invoice`}
                  download
                  className="mt-3 inline-block text-sm font-medium text-blue-600 hover:underline"
                >
                  Download invoice (PDF)
                </a>
              )}
            </section>
          )}

          {/* Full status history, including notes */}
          <section className="rounded-2xl border border-zinc-200 bg-white p-5 text-sm">
            <h2 className="mb-3 font-semibold text-zinc-900">Status history</h2>
            <ol className="space-y-3">
              {[...order.history].reverse().map((h) => (
                <li key={h.id} className="border-l-2 border-zinc-200 pl-3">
                  <p className="font-medium text-zinc-800">
                    {STATUS_LABEL[h.status]}
                    {h.by && <span className="font-normal text-zinc-500"> · by {h.by}</span>}
                  </p>
                  <p className="text-xs text-zinc-500">{formatDate(h.createdAt)}</p>
                  {h.note && <p className="mt-0.5 text-zinc-600">{h.note}</p>}
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </div>
  );
}
