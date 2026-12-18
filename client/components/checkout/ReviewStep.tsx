// Step 3: check everything before paying.
import Image from "next/image";
import { formatPrice } from "@/lib/format";
import type { Address, Cart, PaymentMethodKey } from "@/lib/types";
import { Alert, Button } from "@/components/ui";
import { methodInfo } from "./paymentMethods";

type Props = {
  cart: Cart;
  address: Address;
  method: PaymentMethodKey;
  error: string;
  onEdit: (step: number) => void;
  onBack: () => void;
  onConfirm: () => void;
};

export default function ReviewStep({ cart, address, method, error, onEdit, onBack, onConfirm }: Props) {
  const info = methodInfo(method);
  const total = cart.summary.total;

  return (
    <div className="space-y-5">
      <h2 className="text-lg font-semibold text-zinc-900">Review your order</h2>

      <div className="grid gap-4 sm:grid-cols-2">
        <section className="rounded-xl border border-zinc-200 p-4 text-sm">
          <div className="mb-1 flex justify-between">
            <h3 className="font-medium text-zinc-900">Deliver to</h3>
            <button type="button" className="text-blue-600 hover:underline" onClick={() => onEdit(0)}>
              Change
            </button>
          </div>
          <p className="text-zinc-700">{address.fullName}</p>
          <p className="text-zinc-600">
            {address.line1}
            {address.line2 && `, ${address.line2}`}, {address.city} {address.postalCode}
          </p>
          <p className="text-zinc-500">{address.phone}</p>
        </section>
        <section className="rounded-xl border border-zinc-200 p-4 text-sm">
          <div className="mb-1 flex justify-between">
            <h3 className="font-medium text-zinc-900">Payment</h3>
            <button type="button" className="text-blue-600 hover:underline" onClick={() => onEdit(1)}>
              Change
            </button>
          </div>
          <p className="text-zinc-700">{info.label}</p>
          <p className="text-zinc-500">{info.online ? "You'll pay on the next screen." : "Pay when the parcel arrives."}</p>
        </section>
      </div>

      {/* Items */}
      <ul className="divide-y divide-zinc-100 rounded-xl border border-zinc-200">
        {cart.items.map((item) => (
          <li key={item.id} className="flex items-center gap-3 p-3 text-sm">
            {item.product.image ? (
              <Image src={item.product.image} alt="" width={48} height={48} className="h-12 w-12 rounded-md border border-zinc-100 object-contain" />
            ) : (
              <div className="h-12 w-12 rounded-md bg-zinc-100" />
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium text-zinc-900">{item.product.title}</p>
              <p className="text-xs text-zinc-500">
                {item.variant.name !== "Default" && <>{item.variant.name} · </>}
                Qty {item.quantity} · Sold by {item.product.seller}
              </p>
              {item.problem && <p className="text-xs font-medium text-red-600">{item.problem}</p>}
            </div>
            <p className="font-medium text-zinc-900">{formatPrice(item.lineTotal)}</p>
          </li>
        ))}
      </ul>

      {/* Totals */}
      <dl className="space-y-1.5 rounded-xl bg-zinc-50 p-4 text-sm">
        <div className="flex justify-between">
          <dt>Subtotal</dt>
          <dd>{formatPrice(cart.summary.subtotal)}</dd>
        </div>
        {cart.summary.discount > 0 && (
          <div className="flex justify-between text-green-700">
            <dt>Discount</dt>
            <dd>- {formatPrice(cart.summary.discount)}</dd>
          </div>
        )}
        <div className="flex justify-between">
          <dt>Delivery</dt>
          <dd>{cart.summary.delivery === 0 ? "Free" : formatPrice(cart.summary.delivery)}</dd>
        </div>
        <div className="flex justify-between border-t border-zinc-200 pt-2 text-base font-bold text-zinc-900">
          <dt>Total</dt>
          <dd>{formatPrice(total)}</dd>
        </div>
      </dl>

      {error && <Alert type="error">{error}</Alert>}
      {!cart.canCheckout && <Alert type="error">Fix the items marked in red in your cart first.</Alert>}

      <div className="flex justify-between border-t border-zinc-100 pt-4">
        <Button variant="secondary" onClick={onBack}>
          Back
        </Button>
        <Button onClick={onConfirm} disabled={!cart.canCheckout}>
          {info.online ? `Continue to pay ${formatPrice(total)}` : "Place order"}
        </Button>
      </div>
    </div>
  );
}
