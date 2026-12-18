// Stock level as a coloured badge. Fewer than 5 = low stock (amber), 0 = out of stock (red).
export const LOW_STOCK = 5;

export default function StockBadge({ stock }: { stock: number }) {
  if (stock === 0) {
    return <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700">Out of stock</span>;
  }
  if (stock < LOW_STOCK) {
    return <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">Low: {stock} left</span>;
  }
  return <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-semibold text-green-800">{stock} in stock</span>;
}
