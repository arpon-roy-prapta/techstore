// The product or order a conversation is about, pinned at the top of the chat.
import Image from "next/image";
import Link from "next/link";
import { ChevronRight, Package } from "lucide-react";
import type { Conversation } from "@/lib/chat";
import { formatPrice } from "@/lib/format";
import { OrderStatusBadge } from "@/components/orders/orderStatus";

export default function AttachmentCard({ conversation }: { conversation: Conversation }) {
  const { product, order, side } = conversation;

  if (product) {
    return (
      <Link
        href={`/products/${product.slug}`}
        className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-white p-2.5 hover:border-blue-300"
      >
        <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-zinc-100">
          {product.image && <Image src={product.image} alt="" fill sizes="48px" className="object-cover" />}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs text-zinc-500">Asking about</p>
          <p className="truncate text-sm font-medium text-zinc-900">{product.title}</p>
          <p className="text-sm font-semibold text-blue-600">{formatPrice(product.price)}</p>
        </div>
        <ChevronRight className="h-4 w-4 shrink-0 text-zinc-400" />
      </Link>
    );
  }

  if (order) {
    // Customers open their own order page; admins open the admin order page
    const href = side === "customer" ? `/orders/${order.id}` : `/admin/orders/${order.id}`;
    return (
      <Link
        href={href}
        className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-white p-2.5 hover:border-blue-300"
      >
        <Package className="h-12 w-12 shrink-0 rounded-lg bg-blue-50 p-3 text-blue-600" />
        <div className="min-w-0 flex-1">
          <p className="text-xs text-zinc-500">Help with order</p>
          <p className="truncate text-sm font-medium text-zinc-900">{order.orderNumber}</p>
          <div className="mt-0.5 flex items-center gap-2">
            <OrderStatusBadge status={order.status} />
            <span className="text-sm font-semibold text-zinc-700">{formatPrice(order.total)}</span>
          </div>
        </div>
        <ChevronRight className="h-4 w-4 shrink-0 text-zinc-400" />
      </Link>
    );
  }

  return null;
}
