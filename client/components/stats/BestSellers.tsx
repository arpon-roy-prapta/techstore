// The 5 best-selling products (by units sold), with their sales.
import Image from "next/image";
import Link from "next/link";
import { formatPrice } from "@/lib/format";

export type BestSeller = {
  productId: string;
  title: string;
  slug: string | null;
  image: string | null;
  quantity: number;
  sales: number;
};

export default function BestSellers({ items }: { items: BestSeller[] }) {
  if (items.length === 0) return <p className="text-sm text-zinc-500">No sales yet.</p>;
  const top = Math.max(...items.map((i) => i.quantity), 1);

  return (
    <ol className="space-y-3">
      {items.map((item, i) => (
        <li key={item.productId} className="flex items-center gap-3">
          <span className="w-4 text-sm font-semibold text-zinc-400">{i + 1}</span>
          <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-zinc-100">
            {item.image && <Image src={item.image} alt="" fill sizes="40px" className="object-cover" />}
          </div>
          <div className="min-w-0 flex-1">
            {item.slug ? (
              <Link href={`/products/${item.slug}`} className="block truncate text-sm font-medium text-zinc-900 hover:text-blue-600">
                {item.title}
              </Link>
            ) : (
              <p className="truncate text-sm font-medium text-zinc-900">{item.title}</p>
            )}
            {/* bar: units sold compared with the best seller */}
            <div className="mt-1 h-1.5 rounded-full bg-zinc-100">
              <div className="h-full rounded-full bg-blue-500" style={{ width: `${(item.quantity / top) * 100}%` }} />
            </div>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-sm font-semibold text-zinc-900">{item.quantity} sold</p>
            <p className="text-xs text-zinc-500">{formatPrice(item.sales)}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
