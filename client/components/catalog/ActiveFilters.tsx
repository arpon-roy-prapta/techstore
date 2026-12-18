"use client";

// Chips showing the filters in use, each with an × to remove it.
import { X } from "lucide-react";
import type { FilterOptions } from "@/lib/types";
import { formatOption, formatPrice } from "@/lib/format";
import { clearFilters, getList, toggleInList, withParam } from "@/lib/catalogUrl";

type Chip = { label: string; remove: () => URLSearchParams };

export default function ActiveFilters({
  options,
  params,
  onChange,
}: {
  options: FilterOptions | null;
  params: URLSearchParams;
  onChange: (next: URLSearchParams) => void;
}) {
  const chips: Chip[] = [];

  for (const slug of getList(params, "brand")) {
    const name = options?.brands.find((b) => b.slug === slug)?.name ?? slug;
    chips.push({ label: name, remove: () => toggleInList(params, "brand", slug) });
  }
  const min = params.get("minPrice");
  const max = params.get("maxPrice");
  if (min || max) {
    const label = `${min ? formatPrice(Number(min)) : "Any"} to ${max ? formatPrice(Number(max)) : "any"}`;
    chips.push({ label, remove: () => withParam(withParam(params, "minPrice", null), "maxPrice", null) });
  }
  if (params.get("rating")) {
    chips.push({ label: `${params.get("rating")}★ & up`, remove: () => withParam(params, "rating", null) });
  }
  if (params.get("inStock") === "1") {
    chips.push({ label: "In stock", remove: () => withParam(params, "inStock", null) });
  }
  if (params.get("onSale") === "1") {
    chips.push({ label: "On sale", remove: () => withParam(params, "onSale", null) });
  }
  for (const filter of options?.specs ?? []) {
    for (const value of getList(params, `f_${filter.key}`)) {
      chips.push({
        label: `${filter.label}: ${formatOption(value, filter.unit)}`,
        remove: () => toggleInList(params, `f_${filter.key}`, value),
      });
    }
  }

  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {chips.map((chip) => (
        <button
          key={chip.label}
          onClick={() => onChange(chip.remove())}
          className="flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700 hover:bg-blue-100"
        >
          {chip.label} <X className="h-3 w-3" aria-label="Remove filter" />
        </button>
      ))}
      <button onClick={() => onChange(clearFilters(params))} className="text-xs font-medium text-zinc-500 underline hover:text-zinc-900">
        Clear all
      </button>
    </div>
  );
}
