"use client";

// The filter sidebar (desktop) and drawer content (mobile).
// It never stores filters itself: it reads them from the URL params and
// calls onChange with new params, and the page updates the URL.
import { useState } from "react";
import { ChevronDown, Star } from "lucide-react";
import type { FilterOptions, SpecFilter } from "@/lib/types";
import { formatOption, formatPrice } from "@/lib/format";
import { getList, toggleInList, withParam } from "@/lib/catalogUrl";

type Props = {
  options: FilterOptions;
  params: URLSearchParams;
  onChange: (next: URLSearchParams) => void;
};

// A collapsible section with a title
function Section({ title, children, defaultOpen = true }: { title: string; children: React.ReactNode; defaultOpen?: boolean }) {
  return (
    <details open={defaultOpen} className="group border-b border-zinc-200 py-4">
      <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-semibold text-zinc-900">
        {title}
        <ChevronDown className="h-4 w-4 text-zinc-400 transition group-open:rotate-180" />
      </summary>
      <div className="mt-3">{children}</div>
    </details>
  );
}

// A list of checkboxes; long lists show the first 6 with a "Show all" button
function CheckboxList({
  items,
  isChecked,
  onToggle,
}: {
  items: { value: string; label: string; count: number }[];
  isChecked: (value: string) => boolean;
  onToggle: (value: string) => void;
}) {
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? items : items.slice(0, 6);
  return (
    <div className="space-y-2">
      {visible.map((item) => (
        <label key={item.value} className="flex cursor-pointer items-center gap-2 text-sm text-zinc-700">
          <input
            type="checkbox"
            checked={isChecked(item.value)}
            onChange={() => onToggle(item.value)}
            className="h-4 w-4 rounded border-zinc-300 accent-blue-600"
          />
          <span className="flex-1">{item.label}</span>
          <span className="text-xs text-zinc-400">{item.count}</span>
        </label>
      ))}
      {items.length > 6 && (
        <button onClick={() => setShowAll(!showAll)} className="text-xs font-medium text-blue-600 hover:underline">
          {showAll ? "Show less" : `Show all ${items.length}`}
        </button>
      )}
    </div>
  );
}

// Min / max price inputs. Applied with the button so the list doesn't reload on every key.
function PriceFilter({ params, onChange, range }: Props & { range: { min: number; max: number } }) {
  const [min, setMin] = useState(params.get("minPrice") ?? "");
  const [max, setMax] = useState(params.get("maxPrice") ?? "");

  function apply(e: React.FormEvent) {
    e.preventDefault();
    let next = withParam(params, "minPrice", min.trim() || null);
    next = withParam(next, "maxPrice", max.trim() || null);
    onChange(next);
  }

  return (
    <form onSubmit={apply} className="space-y-2">
      <div className="flex items-center gap-2">
        <input
          type="number"
          inputMode="numeric"
          min={0}
          placeholder={String(range.min)}
          value={min}
          onChange={(e) => setMin(e.target.value)}
          aria-label="Minimum price"
          className="w-full rounded-lg border border-zinc-300 px-2 py-1.5 text-sm outline-none focus:border-blue-500"
        />
        <span className="text-zinc-400">-</span>
        <input
          type="number"
          inputMode="numeric"
          min={0}
          placeholder={String(range.max)}
          value={max}
          onChange={(e) => setMax(e.target.value)}
          aria-label="Maximum price"
          className="w-full rounded-lg border border-zinc-300 px-2 py-1.5 text-sm outline-none focus:border-blue-500"
        />
      </div>
      <div className="flex items-center justify-between">
        <span className="text-xs text-zinc-400">
          {formatPrice(range.min)} to {formatPrice(range.max)}
        </span>
        <button type="submit" className="rounded-lg bg-zinc-900 px-3 py-1 text-xs font-medium text-white hover:bg-zinc-700">
          Apply
        </button>
      </div>
    </form>
  );
}

function SpecSection({ filter, params, onChange }: { filter: SpecFilter } & Omit<Props, "options">) {
  const name = `f_${filter.key}`;
  const selected = getList(params, name);
  return (
    <Section title={filter.label}>
      <CheckboxList
        items={filter.options.map((o) => ({ value: o.value, label: formatOption(o.value, filter.unit), count: o.count }))}
        isChecked={(v) => selected.includes(v)}
        onToggle={(v) => onChange(toggleInList(params, name, v))}
      />
    </Section>
  );
}

export default function FilterPanel({ options, params, onChange }: Props) {
  const selectedBrands = getList(params, "brand");
  const rating = params.get("rating");

  return (
    <div>
      <Section title="Availability">
        <label className="flex cursor-pointer items-center gap-2 text-sm text-zinc-700">
          <input
            type="checkbox"
            checked={params.get("inStock") === "1"}
            onChange={(e) => onChange(withParam(params, "inStock", e.target.checked ? "1" : null))}
            className="h-4 w-4 rounded border-zinc-300 accent-blue-600"
          />
          In stock only
        </label>
        <label className="mt-2 flex cursor-pointer items-center gap-2 text-sm text-zinc-700">
          <input
            type="checkbox"
            checked={params.get("onSale") === "1"}
            onChange={(e) => onChange(withParam(params, "onSale", e.target.checked ? "1" : null))}
            className="h-4 w-4 rounded border-zinc-300 accent-blue-600"
          />
          On sale
        </label>
      </Section>

      <Section title="Price (BDT)">
        {/* key: reset the inputs when the URL price changes (e.g. "Clear all") */}
        <PriceFilter
          key={`${params.get("minPrice")}-${params.get("maxPrice")}`}
          options={options}
          params={params}
          onChange={onChange}
          range={options.price}
        />
      </Section>

      {options.brands.length > 0 && (
        <Section title="Brand">
          <CheckboxList
            items={options.brands.map((b) => ({ value: b.slug, label: b.name, count: b.count }))}
            isChecked={(v) => selectedBrands.includes(v)}
            onToggle={(v) => onChange(toggleInList(params, "brand", v))}
          />
        </Section>
      )}

      <Section title="Customer rating">
        <div className="space-y-2">
          {[4, 3, 2].map((stars) => (
            <label key={stars} className="flex cursor-pointer items-center gap-2 text-sm text-zinc-700">
              <input
                type="radio"
                name="rating"
                checked={rating === String(stars)}
                onChange={() => onChange(withParam(params, "rating", String(stars)))}
                className="h-4 w-4 accent-blue-600"
              />
              <span className="flex items-center gap-1">
                {stars} <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> &amp; up
              </span>
            </label>
          ))}
          {rating && (
            <button onClick={() => onChange(withParam(params, "rating", null))} className="text-xs font-medium text-blue-600 hover:underline">
              Any rating
            </button>
          )}
        </div>
      </Section>

      {/* Filters that depend on the category, e.g. RAM for laptops */}
      {options.specs.map((filter) => (
        <SpecSection key={filter.key} filter={filter} params={params} onChange={onChange} />
      ))}
    </div>
  );
}
