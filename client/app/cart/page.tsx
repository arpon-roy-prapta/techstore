"use client";

// The shopping cart. The cart lives in the database, so it is the same on
// every device the user logs in from.
//
// Every change (quantity, remove) is sent to the API straight away. The API
// answers with the whole updated cart, so the totals shown here always come
// from the server and can't drift out of date.
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2, Truck } from "lucide-react";
import RequireRole from "@/components/RequireRole";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { api, ApiError } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import { formatPrice } from "@/lib/format";
import type { Cart, CartItem } from "@/lib/types";
import { Alert, Button, Spinner } from "@/components/ui";

export default function CartPage() {
  return (
    <RequireRole roles={["CUSTOMER", "SELLER"]}>
      {() => <CartView />}
    </RequireRole>
  );
}

function CartView() {

  const { setCartCount } = useAuth();
  const toast = useToast();
  const loaded = useApi<Cart>("/cart");
  const [updated, setUpdated] = useState<Cart | null>(null); // the cart after our own changes
  const [busyId, setBusyId] = useState<string | null>(null); // the item being changed
  const [error, setError] = useState("");

  const cart = updated ?? loaded.data;

  // Sends one change to the API and shows the cart it sends back
  async function change(itemId: string, request: () => Promise<Cart>) {
    setBusyId(itemId);
    setError("");
    try {
      const next = await request();
      setUpdated(next);
      setCartCount(next.items.reduce((sum, i) => sum + i.quantity, 0)); // navbar badge
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not update your cart. Please try again.");
    } finally {
      setBusyId(null);
    }
  }

  const setQuantity = (item: CartItem, quantity: number) =>
    change(item.id, () => api<Cart>(`/cart/items/${item.id}`, { method: "PATCH", body: { quantity } }));
  const remove = async (item: CartItem) => {
    await change(item.id, () => api<Cart>(`/cart/items/${item.id}`, { method: "DELETE" }));
    toast.info(`Removed ${item.product.title} from your cart`);
  };

  if (loaded.error && !cart) {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 py-10">
        <Alert type="error">{loaded.error}</Alert>
      </div>
    );
  }
  if (!cart) {
    return (
      <div className="flex flex-1 items-center justify-center py-24">
        <Spinner />
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-3 px-4 py-20 text-center">
        <ShoppingBag className="h-14 w-14 text-zinc-300" />
        <h1 className="text-2xl font-bold text-zinc-900">Your cart is empty</h1>
        <p className="text-zinc-500">Browse the shop and add something you like.</p>
        <div className="mt-2 flex gap-3">
          <Link href="/products" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">
            Start shopping
          </Link>
          <Link href="/wishlist" className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-50">
            View wishlist
          </Link>
        </div>
      </div>
    );
  }

  const { summary } = cart;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8">
      <title>Your cart | TechStore</title>
      <h1 className="text-2xl font-bold text-zinc-900">Your cart</h1>
      <p className="text-sm text-zinc-500">
        {summary.itemCount} {summary.itemCount === 1 ? "item" : "items"}
      </p>

      {error && (
        <div className="mt-4" role="alert">
          <Alert type="error">{error}</Alert>
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px] lg:items-start">
        {/* Items */}
        <ul className="divide-y divide-zinc-100 rounded-2xl border border-zinc-200 bg-white">
          {cart.items.map((item) => (
            <CartRow
              key={item.id}
              item={item}
              busy={busyId === item.id}
              onQuantity={(q) => setQuantity(item, q)}
              onRemove={() => remove(item)}
            />
          ))}
        </ul>

        {/* Order summary */}
        <aside className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-5 lg:sticky lg:top-24">
          <h2 className="text-lg font-semibold text-zinc-900">Order summary</h2>
          <dl className="space-y-2 text-sm">
            <Row label="Subtotal" value={formatPrice(summary.subtotal)} />
            {summary.discount > 0 && (
              <Row label="Discount" value={`- ${formatPrice(summary.discount)}`} className="text-green-700" />
            )}
            <Row label="Delivery" value={summary.delivery === 0 ? "Free" : formatPrice(summary.delivery)} />
            <div className="border-t border-zinc-200 pt-2">
              <Row label="Total" value={formatPrice(summary.total)} className="text-base font-bold text-zinc-900" />
            </div>
          </dl>

          {/* Free delivery hint */}
          <p className="flex items-start gap-2 rounded-lg bg-zinc-50 p-3 text-xs text-zinc-600">
            <Truck className="h-4 w-4 shrink-0 text-blue-600" />
            {summary.amountForFreeDelivery > 0
              ? `Free delivery on orders above ${formatPrice(summary.freeDeliveryAbove)}. You are ${formatPrice(summary.amountForFreeDelivery)} away.`
              : `You get free delivery on orders above ${formatPrice(summary.freeDeliveryAbove)}.`}
          </p>

          {!cart.canCheckout && (
            <Alert type="error">Some items need your attention before you can check out.</Alert>
          )}
          {cart.canCheckout ? (
            <Link
              href="/checkout"
              className="block w-full rounded-lg bg-blue-600 py-3 text-center text-sm font-semibold text-white hover:bg-blue-700"
            >
              Proceed to checkout
            </Link>
          ) : (
            <Button className="w-full py-3" disabled>
              Proceed to checkout
            </Button>
          )}
          <Link href="/products" className="block text-center text-sm font-medium text-blue-600 hover:underline">
            Continue shopping
          </Link>
        </aside>
      </div>
    </div>
  );
}

function Row({ label, value, className = "" }: { label: string; value: string; className?: string }) {
  return (
    <div className={`flex justify-between gap-4 ${className}`}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

// One line of the cart: picture, name, option, price, quantity and remove
function CartRow({
  item,
  busy,
  onQuantity,
  onRemove,
}: {
  item: CartItem;
  busy: boolean;
  onQuantity: (q: number) => void;
  onRemove: () => void;
}) {
  const unitPrice = item.salePrice ?? item.price;
  const canChange = item.available && !busy;

  return (
    <li className={`flex gap-4 p-4 ${busy ? "opacity-60" : ""}`}>
      <Link href={`/products/${item.product.slug}`} className="shrink-0">
        {item.product.image ? (
          <Image
            src={item.product.image}
            alt={item.product.title}
            width={88}
            height={88}
            className="h-20 w-20 rounded-lg border border-zinc-100 object-contain sm:h-22 sm:w-22"
          />
        ) : (
          <div className="h-20 w-20 rounded-lg bg-zinc-100" />
        )}
      </Link>

      <div className="min-w-0 flex-1">
        <div className="flex flex-col gap-1 sm:flex-row sm:justify-between sm:gap-4">
          <div className="min-w-0">
            <Link
              href={`/products/${item.product.slug}`}
              className="line-clamp-2 font-medium text-zinc-900 hover:text-blue-600"
            >
              {item.product.title}
            </Link>
            <p className="text-xs text-zinc-500">
              {item.variant.name !== "Default" && <>{item.variant.name} · </>}Sold by {item.product.seller}
            </p>
          </div>
          <div className="text-left sm:text-right">
            <p className="font-semibold text-zinc-900">{formatPrice(item.lineTotal)}</p>
            <p className="text-xs text-zinc-500">
              {formatPrice(unitPrice)} each
              {item.salePrice != null && <span className="ml-1 text-zinc-400 line-through">{formatPrice(item.price)}</span>}
            </p>
          </div>
        </div>

        {item.problem && <p className="mt-1 text-sm font-medium text-red-600">{item.problem}</p>}

        <div className="mt-3 flex items-center justify-between gap-3">
          {/* Quantity: never above the stock (the API checks this too) */}
          <div className="flex items-center rounded-lg border border-zinc-300">
            <button
              type="button"
              className="p-2 text-zinc-600 hover:bg-zinc-100 disabled:text-zinc-300"
              onClick={() => onQuantity(Math.min(item.quantity - 1, item.maxQuantity))}
              disabled={!canChange || item.quantity <= 1}
              aria-label={`Decrease quantity of ${item.product.title}`}
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="w-10 text-center text-sm font-semibold" aria-live="polite">
              {item.quantity}
            </span>
            <button
              type="button"
              className="p-2 text-zinc-600 hover:bg-zinc-100 disabled:text-zinc-300"
              onClick={() => onQuantity(item.quantity + 1)}
              disabled={!canChange || item.quantity >= item.maxQuantity}
              aria-label={`Increase quantity of ${item.product.title}`}
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
          {item.available && item.quantity >= item.maxQuantity && !item.problem && (
            <span className="hidden text-xs text-amber-600 sm:inline">Maximum available</span>
          )}
          <button
            type="button"
            onClick={onRemove}
            disabled={busy}
            className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm text-zinc-500 hover:bg-red-50 hover:text-red-600"
          >
            <Trash2 className="h-4 w-4" /> Remove
          </button>
        </div>
      </div>
    </li>
  );
}
