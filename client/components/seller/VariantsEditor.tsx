"use client";

// Variants: each row is one version of the product (e.g. Black / 256GB)
// with its own SKU, price, discount price and stock.
import { Plus, Trash2 } from "lucide-react";
import { LOW_STOCK } from "./StockBadge";

export type VariantRow = {
  key: string; // only for React lists
  id?: string; // set for variants that already exist
  color: string;
  storage: string;
  sku: string;
  price: string;
  discountPrice: string;
  stock: string;
};

let counter = 0;
export const emptyVariant = (): VariantRow => ({
  key: `new-${++counter}`,
  color: "",
  storage: "",
  sku: "",
  price: "",
  discountPrice: "",
  stock: "",
});

type Props = {
  variants: VariantRow[];
  onChange: (variants: VariantRow[]) => void;
  errors: Record<string, string>; // e.g. { "variants.0.sku": "SKU is required" }
};

const columns: { name: keyof VariantRow; label: string; placeholder?: string; type?: string; width: string }[] = [
  { name: "color", label: "Color", placeholder: "e.g. Black", width: "sm:col-span-2" },
  { name: "storage", label: "Storage", placeholder: "e.g. 256GB", width: "sm:col-span-2" },
  { name: "sku", label: "SKU", placeholder: "e.g. TS-100-1", width: "sm:col-span-2" },
  { name: "price", label: "Price (৳)", type: "number", width: "sm:col-span-2" },
  { name: "discountPrice", label: "Discount price (৳)", placeholder: "optional", type: "number", width: "sm:col-span-2" },
  { name: "stock", label: "Stock", type: "number", width: "sm:col-span-1" },
];

export default function VariantsEditor({ variants, onChange, errors }: Props) {
  const update = (index: number, name: keyof VariantRow, value: string) =>
    onChange(variants.map((v, i) => (i === index ? { ...v, [name]: value } : v)));

  return (
    <div className="space-y-3">
      {variants.map((v, index) => {
        const stock = Number(v.stock);
        const lowStock = v.stock !== "" && stock < LOW_STOCK;
        return (
          <div key={v.key} className="rounded-xl border border-zinc-200 p-3">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-sm font-semibold text-zinc-700">
                Variant {index + 1} {index === 0 && <span className="font-normal text-zinc-500">(shown first)</span>}
              </p>
              {variants.length > 1 && (
                <button
                  type="button"
                  onClick={() => onChange(variants.filter((_, i) => i !== index))}
                  className="flex items-center gap-1 text-xs text-zinc-500 hover:text-red-600"
                  aria-label={`Remove variant ${index + 1}`}
                >
                  <Trash2 className="h-3.5 w-3.5" /> Remove
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-11">
              {columns.map((col) => {
                const error = errors[`variants.${index}.${col.name}`];
                const id = `variant-${v.key}-${col.name}`;
                return (
                  <div key={col.name} className={col.width}>
                    <label htmlFor={id} className="mb-1 block text-xs font-medium text-zinc-600">
                      {col.label}
                    </label>
                    <input
                      id={id}
                      type={col.type ?? "text"}
                      min={col.type === "number" ? 0 : undefined}
                      value={v[col.name] ?? ""}
                      placeholder={col.placeholder}
                      onChange={(e) => update(index, col.name, e.target.value)}
                      aria-invalid={!!error}
                      className={`w-full rounded-lg border px-2.5 py-1.5 text-sm outline-none focus:ring-2 ${
                        error ? "border-red-400 focus:ring-red-100" : "border-zinc-300 focus:border-blue-500 focus:ring-blue-100"
                      }`}
                    />
                    {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
                  </div>
                );
              })}
            </div>

            {lowStock && (
              <p className="mt-2 text-xs font-medium text-amber-700">
                {stock === 0 ? "Out of stock: customers can't buy this variant." : `Low stock: only ${stock} left.`}
              </p>
            )}
          </div>
        );
      })}

      <button
        type="button"
        onClick={() => onChange([...variants, emptyVariant()])}
        disabled={variants.length >= 20}
        className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-zinc-300 px-3 py-2 text-sm font-medium text-zinc-700 hover:border-blue-400 hover:text-blue-600"
      >
        <Plus className="h-4 w-4" /> Add variant
      </button>
      <p className="text-xs text-zinc-500">
        Sold in one version only? Keep one variant and leave color and storage empty.
      </p>
      {errors.variants && <p className="text-sm text-red-600">{errors.variants}</p>}
    </div>
  );
}
