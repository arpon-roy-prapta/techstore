"use client";

// The wishlist: products the user saved for later.
// "Move to cart" adds one of the product to the cart and removes it from here.
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Heart, ShoppingCart, Star, Trash2 } from "lucide-react";
import RequireRole from "@/components/RequireRole";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { api, ApiError } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import { formatPrice } from "@/lib/format";
import type { WishlistItem } from "@/lib/types";
import { Alert, Button, Spinner } from "@/components/ui";

type Notice = { type: "success" | "error"; text: React.ReactNode } | null;

export default function WishlistPage() {
  return (
    <RequireRole roles={["CUSTOMER", "SELLER"]}>
      {() => <WishlistView />}
    </RequireRole>
  );
}

function WishlistView() {
  const { setCartCount } = useAuth();
  const toast = useToast();
  const loaded = useApi<{ items: WishlistItem[] }>("/wishlist");
  const [removedIds, setRemovedIds] = useState<string[]>([]); // hidden after move / remove
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice>(null);

  const items = loaded.data?.items.filter((i) => !removedIds.includes(i.id));

  async function moveToCart(item: WishlistItem) {
    setBusyId(item.id);
    setNotice(null);
    try {
      const { count, variantName } = await api<{ count: number; variantName: string }>(
        `/wishlist/${item.id}/move-to-cart`,
        { method: "POST" },
      );
      setCartCount(count); // navbar badge updates straight away
      setRemovedIds((ids) => [...ids, item.id]);
      const option = variantName !== "Default" ? ` (${variantName})` : "";
      setNotice({
        type: "success",
        text: (
          <>
            Moved {item.title}
            {option} to your cart.{" "}
            <Link href="/cart" className="font-semibold underline">
              View cart
            </Link>
          </>
        ),
      });
    } catch (err) {
      setNotice({ type: "error", text: err instanceof ApiError ? err.message : "Could not move it to your cart." });
    } finally {
      setBusyId(null);
    }
  }

  async function remove(item: WishlistItem) {
    setBusyId(item.id);
    setNotice(null);
    try {
      await api(`/wishlist/${item.id}`, { method: "DELETE" });
      setRemovedIds((ids) => [...ids, item.id]);
      toast.info("Removed from your wishlist");
    } catch (err) {
      setNotice({ type: "error", text: err instanceof ApiError ? err.message : "Could not remove it." });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8">
      <title>Wishlist | TechStore</title>
      <h1 className="text-2xl font-bold text-zinc-900">My wishlist</h1>
      {items && (
        <p className="text-sm text-zinc-500">
          {items.length} saved {items.length === 1 ? "product" : "products"}
        </p>
      )}

      {notice && (
        <div className="mt-4" role="status">
          <Alert type={notice.type}>{notice.text}</Alert>
        </div>
      )}
      {loaded.error && (
        <div className="mt-4">
          <Alert type="error">{loaded.error}</Alert>
        </div>
      )}

      {!items && !loaded.error && (
        <div className="flex justify-center py-24">
          <Spinner />
        </div>
      )}

      {items && items.length === 0 && (
        <div className="mx-auto flex max-w-md flex-col items-center gap-3 py-16 text-center">
          <Heart className="h-14 w-14 text-zinc-300" />
          <p className="text-lg font-semibold text-zinc-900">Your wishlist is empty</p>
          <p className="text-zinc-500">Tap &quot;Add to wishlist&quot; on any product to save it here.</p>
          <Link href="/products" className="mt-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">
            Browse products
          </Link>
        </div>
      )}

      {items && items.length > 0 && (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <li key={item.id} className="flex flex-col rounded-2xl border border-zinc-200 bg-white p-4">
              <Link href={`/products/${item.slug}`} className="flex gap-4">
                {item.image ? (
                  <Image
                    src={item.image}
                    alt={item.title}
                    width={96}
                    height={96}
                    className="h-24 w-24 shrink-0 rounded-lg border border-zinc-100 object-contain"
                  />
                ) : (
                  <div className="h-24 w-24 shrink-0 rounded-lg bg-zinc-100" />
                )}
                <div className="min-w-0">
                  <p className="text-xs text-zinc-500">{item.brand}</p>
                  <p className="line-clamp-2 font-medium text-zinc-900 hover:text-blue-600">{item.title}</p>
                  {item.reviewCount > 0 && (
                    <p className="mt-1 flex items-center gap-1 text-xs text-zinc-500">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {item.rating.toFixed(1)} ({item.reviewCount})
                    </p>
                  )}
                  <p className="mt-1 font-semibold text-zinc-900">
                    {item.hasVariants && <span className="text-xs font-normal text-zinc-500">From </span>}
                    {formatPrice(item.salePrice ?? item.price)}
                    {item.salePrice != null && (
                      <span className="ml-2 text-sm font-normal text-zinc-400 line-through">{formatPrice(item.price)}</span>
                    )}
                  </p>
                  <p className={`text-xs font-medium ${item.inStock ? "text-green-700" : "text-red-600"}`}>
                    {!item.available ? "No longer sold" : item.inStock ? "In stock" : "Out of stock"}
                  </p>
                </div>
              </Link>

              <div className="mt-4 flex gap-2 pt-1">
                <Button
                  className="flex-1"
                  onClick={() => moveToCart(item)}
                  loading={busyId === item.id}
                  disabled={!item.inStock || !!busyId}
                >
                  <ShoppingCart className="h-4 w-4" /> Move to cart
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => remove(item)}
                  disabled={!!busyId}
                  aria-label={`Remove ${item.title} from wishlist`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
              {item.hasVariants && item.inStock && (
                <p className="mt-2 text-xs text-zinc-400">Adds the main option. Pick another on the product page.</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
