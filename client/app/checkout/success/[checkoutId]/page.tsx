"use client";

// Order confirmation, shown after a successful checkout.
import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { CheckCircle2, Download } from "lucide-react";
import RequireRole from "@/components/RequireRole";
import { useApi } from "@/lib/useApi";
import { formatPrice } from "@/lib/format";
import type { CheckoutSummary } from "@/lib/types";
import { Alert, Spinner } from "@/components/ui";
import { methodInfo } from "@/components/checkout/paymentMethods";

export default function CheckoutSuccessPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <RequireRole roles={["CUSTOMER", "SELLER"]}>{() => <Confirmation />}</RequireRole>
    </Suspense>
  );
}

function Confirmation() {
  const { checkoutId } = useParams<{ checkoutId: string }>();
  const { data, error } = useApi<CheckoutSummary>(`/checkout/${checkoutId}`);

  if (error) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-10">
        <Alert type="error">{error}</Alert>
      </div>
    );
  }
  if (!data) {
    return (
      <div className="flex flex-1 items-center justify-center py-24">
        <Spinner />
      </div>
    );
  }

  const paid = data.paymentStatus === "PAID";
  const a = data.address;

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10">
      <title>Order confirmed | TechStore</title>
      <div className="flex flex-col items-center text-center">
        <CheckCircle2 className="h-16 w-16 text-green-600" />
        <h1 className="mt-3 text-2xl font-bold text-zinc-900">Thank you! Your order is placed.</h1>
        <p className="mt-1 text-zinc-500">
          {paid
            ? `We received your payment of ${formatPrice(data.total)}.`
            : `Please keep ${formatPrice(data.total)} ready to pay when your parcel arrives.`}
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          {/* A normal link: the browser downloads the PDF from the API */}
          <a
            href={`/api/checkout/${data.checkoutId}/invoice`}
            download
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <Download className="h-4 w-4" /> Download invoice (PDF)
          </a>
          <Link href="/products" className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-50">
            Continue shopping
          </Link>
        </div>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <section className="rounded-xl border border-zinc-200 bg-white p-4 text-sm">
          <h2 className="mb-1 font-medium text-zinc-900">Delivering to</h2>
          <p className="text-zinc-700">{a.fullName}</p>
          <p className="text-zinc-600">
            {a.line1}
            {a.line2 && `, ${a.line2}`}, {a.city} {a.postalCode}
          </p>
          <p className="text-zinc-500">{a.phone}</p>
        </section>
        <section className="rounded-xl border border-zinc-200 bg-white p-4 text-sm">
          <h2 className="mb-1 font-medium text-zinc-900">Payment</h2>
          <p className="text-zinc-700">{methodInfo(data.method).label}</p>
          <p className={paid ? "font-medium text-green-700" : "text-amber-700"}>{paid ? "Paid" : "Pay on delivery"}</p>
          <p className="text-zinc-500">{new Date(data.placedAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</p>
        </section>
      </div>

      {data.orders.length > 1 && (
        <p className="mt-6 text-sm text-zinc-500">
          Your items come from {data.orders.length} sellers, so they arrive as {data.orders.length} separate orders.
        </p>
      )}

      <div className="mt-4 space-y-4">
        {data.orders.map((order) => (
          <section key={order.id} className="rounded-xl border border-zinc-200 bg-white">
            <header className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 px-4 py-3 text-sm">
              <div>
                <p className="font-semibold text-zinc-900">Order {order.orderNumber}</p>
                <p className="text-zinc-500">Sold by {order.seller}</p>
              </div>
              <div className="text-right">
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                  {order.status === "PENDING" ? "Waiting for seller to confirm" : order.status}
                </span>
                {order.transactionId && <p className="mt-1 font-mono text-xs text-zinc-400">{order.transactionId}</p>}
              </div>
            </header>
            <ul className="divide-y divide-zinc-100">
              {order.items.map((item) => (
                <li key={item.id} className="flex items-center gap-3 px-4 py-3 text-sm">
                  {item.imageUrl ? (
                    <Image src={item.imageUrl} alt="" width={48} height={48} className="h-12 w-12 rounded-md border border-zinc-100 object-contain" />
                  ) : (
                    <div className="h-12 w-12 rounded-md bg-zinc-100" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-zinc-900">{item.title}</p>
                    <p className="text-xs text-zinc-500">
                      {item.variantName !== "Default" && <>{item.variantName} · </>}
                      {item.quantity} × {formatPrice(item.unitPrice)}
                    </p>
                  </div>
                  <p className="font-medium text-zinc-900">{formatPrice(item.lineTotal)}</p>
                </li>
              ))}
            </ul>
            <footer className="space-y-1 border-t border-zinc-100 px-4 py-3 text-sm">
              <div className="flex justify-between text-zinc-600">
                <span>Delivery</span>
                <span>{order.shippingFee > 0 ? formatPrice(order.shippingFee) : "Free"}</span>
              </div>
              <div className="flex justify-between font-semibold text-zinc-900">
                <span>Order total</span>
                <span>{formatPrice(order.total)}</span>
              </div>
            </footer>
          </section>
        ))}
      </div>

      <div className="mt-6 flex justify-between rounded-xl bg-zinc-900 px-5 py-4 text-white">
        <span className="font-semibold">Total</span>
        <span className="text-lg font-bold">{formatPrice(data.total)}</span>
      </div>
    </div>
  );
}
