"use client";

// The "buy box" on the product page: price, stock, quantity and the action buttons.
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { GitCompareArrows, Heart, MessageCircle, Minus, Plus, ShoppingCart, Zap } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { api, ApiError } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import { messagesHref } from "@/lib/chat";
import { formatPrice } from "@/lib/format";
import { addToCompare, startNewCompare, useCompareList, type CompareItem } from "@/lib/compare";
import type { ProductDetail, Variant } from "@/lib/types";
import { Alert, Button } from "@/components/ui";

const MAX_QUANTITY = 10; // per click; the API also checks the stock

type Notice = { type: "success" | "error" | "info"; text: React.ReactNode } | null;

export default function PurchasePanel({ product, variant }: { product: ProductDetail; variant: Variant }) {
  const router = useRouter();
  const { user, setCartCount } = useAuth();
  const toast = useToast();
  const [quantity, setQuantity] = useState(1);
  const [busy, setBusy] = useState<"cart" | "buy" | "wish" | "chat" | null>(null);
  const [notice, setNotice] = useState<Notice>(null);

  const isShopper = user?.role === "CUSTOMER" || user?.role === "SELLER";
  const inStock = variant.stock > 0;
  const maxQuantity = Math.max(1, Math.min(variant.stock, MAX_QUANTITY));
  const qty = Math.min(quantity, maxQuantity); // keep it valid when the variant changes

  // Is this product already in the wishlist? (loaded once, then changed locally)
  const wishlist = useApi<{ productIds: string[] }>(isShopper ? "/wishlist/ids" : null);
  const [savedOverride, setSavedOverride] = useState<boolean | null>(null);
  const saved = savedOverride ?? !!wishlist.data?.productIds.includes(product.id);

  const compareList = useCompareList();
  const inCompare = compareList.some((i) => i.slug === product.slug);

  // Guests are sent to login and come back here afterwards
  function requireShopper(): boolean {
    if (!user) {
      router.push(`/login?next=${encodeURIComponent(`/products/${product.slug}`)}`);
      return false;
    }
    if (!isShopper) {
      setNotice({ type: "info", text: "Admin accounts can't shop. Log in as a customer to buy." });
      return false;
    }
    return true;
  }

  async function addToCart(goToCart: boolean) {
    if (!requireShopper()) return;
    setBusy(goToCart ? "buy" : "cart");
    setNotice(null);
    try {
      const { count } = await api<{ count: number }>("/cart/items", {
        method: "POST",
        body: { variantId: variant.id, quantity: qty },
      });
      setCartCount(count); // update the badge in the navbar straight away
      if (goToCart) {
        router.push("/cart");
        return;
      }
      setNotice({
        type: "success",
        text: (
          <>
            Added {qty} × {product.title} to your cart.{" "}
            <Link href="/cart" className="font-semibold underline">
              View cart
            </Link>
          </>
        ),
      });
    } catch (err) {
      setNotice({ type: "error", text: err instanceof ApiError ? err.message : "Could not add to cart." });
    } finally {
      setBusy(null);
    }
  }

  async function toggleWishlist() {
    if (!requireShopper()) return;
    setBusy("wish");
    setNotice(null);
    try {
      if (saved) await api(`/wishlist/${product.id}`, { method: "DELETE" });
      else await api("/wishlist", { method: "POST", body: { productId: product.id } });
      setSavedOverride(!saved);
      toast.success(saved ? "Removed from your wishlist" : "Saved to your wishlist");
    } catch (err) {
      setNotice({ type: "error", text: err instanceof ApiError ? err.message : "Could not update your wishlist." });
    } finally {
      setBusy(null);
    }
  }

  // "Ask the seller": open (or reopen) a chat about this product, then go to it
  async function askSeller() {
    if (!requireShopper() || !user) return;
    setBusy("chat");
    setNotice(null);
    try {
      const { conversationId } = await api<{ conversationId: string }>(`/chat/product/${product.id}`, { method: "POST" });
      router.push(`${messagesHref(user.role)}?c=${conversationId}`);
    } catch (err) {
      setNotice({ type: "error", text: err instanceof ApiError ? err.message : "Could not open the chat." });
      setBusy(null);
    }
  }

  function compare() {
    const top = product.category.parent ?? product.category; // compare within e.g. "Laptops"
    const item: CompareItem = {
      slug: product.slug,
      title: product.title,
      image: product.images[0]?.url ?? null,
      category: top.slug,
      categoryName: top.name,
    };
    const result = addToCompare(item);
    const link = (
      <Link href="/compare" className="font-semibold underline">
        Open compare
      </Link>
    );
    if (result === "added" || result === "exists") {
      setNotice({ type: "success", text: <>This product is in your compare list. {link}</> });
    } else if (result === "full") {
      setNotice({ type: "error", text: <>You can compare up to 3 products. Remove one first. {link}</> });
    } else {
      setNotice({
        type: "info",
        text: (
          <>
            Your compare list has {compareList[0]?.categoryName}. You can only compare products from the same
            category.{" "}
            <button
              type="button"
              className="font-semibold underline"
              onClick={() => {
                startNewCompare(item);
                setNotice({ type: "success", text: <>Started a new comparison with this product. {link}</> });
              }}
            >
              Start a new comparison
            </button>
          </>
        ),
      });
    }
  }

  const finalPrice = variant.salePrice ?? variant.price;
  const discount = variant.salePrice ? Math.round(((variant.price - variant.salePrice) / variant.price) * 100) : 0;

  return (
    <div className="space-y-5">
      {/* Price */}
      <div>
        <div className="flex flex-wrap items-baseline gap-3">
          <span className={`text-3xl font-bold ${variant.salePrice ? "text-red-600" : "text-zinc-900"}`}>
            {formatPrice(finalPrice)}
          </span>
          {variant.salePrice && (
            <>
              <span className="text-lg text-zinc-400 line-through">{formatPrice(variant.price)}</span>
              <span className="rounded-full bg-red-100 px-2 py-0.5 text-sm font-semibold text-red-700">-{discount}%</span>
            </>
          )}
        </div>
        {variant.salePrice && (
          <p className="mt-1 text-sm text-green-700">You save {formatPrice(variant.price - variant.salePrice)}</p>
        )}
      </div>

      {/* Stock */}
      <p
        className={`text-sm font-medium ${
          !inStock ? "text-red-600" : variant.stock <= 5 ? "text-amber-600" : "text-green-700"
        }`}
      >
        {!inStock ? "Out of stock" : variant.stock <= 5 ? `Only ${variant.stock} left in stock` : "In stock"}
      </p>

      {/* Quantity */}
      {inStock && (
        <div className="flex items-center gap-3">
          <span className="text-sm text-zinc-600">Quantity</span>
          <div className="flex items-center rounded-lg border border-zinc-300">
            <button
              type="button"
              className="p-2 text-zinc-600 hover:bg-zinc-100 disabled:text-zinc-300"
              onClick={() => setQuantity(qty - 1)}
              disabled={qty <= 1}
              aria-label="Decrease quantity"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="w-10 text-center text-sm font-semibold" aria-live="polite">
              {qty}
            </span>
            <button
              type="button"
              className="p-2 text-zinc-600 hover:bg-zinc-100 disabled:text-zinc-300"
              onClick={() => setQuantity(qty + 1)}
              disabled={qty >= maxQuantity}
              aria-label="Increase quantity"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main buttons */}
      <div className="grid gap-2 sm:grid-cols-2">
        <Button className="py-3" onClick={() => addToCart(false)} loading={busy === "cart"} disabled={!inStock || !!busy}>
          <ShoppingCart className="h-4 w-4" /> Add to cart
        </Button>
        <Button
          className="bg-zinc-900 py-3 hover:bg-zinc-800 disabled:bg-zinc-400"
          onClick={() => addToCart(true)}
          loading={busy === "buy"}
          disabled={!inStock || !!busy}
        >
          <Zap className="h-4 w-4" /> Buy now
        </Button>
      </div>

      {/* Secondary buttons */}
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={toggleWishlist} loading={busy === "wish"} aria-pressed={saved}>
          <Heart className={`h-4 w-4 ${saved ? "fill-red-500 text-red-500" : ""}`} />
          {saved ? "Saved to wishlist" : "Add to wishlist"}
        </Button>
        <Button variant="secondary" onClick={compare} aria-pressed={inCompare}>
          <GitCompareArrows className="h-4 w-4" />
          {inCompare ? "In compare list" : "Add to compare"}
        </Button>
        <Button variant="ghost" onClick={askSeller} loading={busy === "chat"}>
          <MessageCircle className="h-4 w-4" /> Ask the seller
        </Button>
      </div>

      {notice && (
        <div role="status">
          <Alert type={notice.type}>{notice.text}</Alert>
        </div>
      )}
    </div>
  );
}
