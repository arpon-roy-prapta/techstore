"use client";

// Lets the customer choose a color and/or storage size. Each combination is
// one variant with its own price and stock, so the page updates when it changes.
import type { Variant } from "@/lib/types";

const unique = (values: (string | null)[]) => [...new Set(values.filter((v): v is string => !!v))];

type Props = { variants: Variant[]; selected: Variant; onSelect: (variant: Variant) => void };

export default function VariantPicker({ variants, selected, onSelect }: Props) {
  if (variants.length < 2) return null;

  const colors = unique(variants.map((v) => v.color));
  const storages = unique(variants.map((v) => v.storage));

  // Products whose variants have neither color nor storage: show the variant names
  if (colors.length === 0 && storages.length === 0) {
    return (
      <OptionGroup label="Option" value={selected.name}>
        {variants.map((v) => (
          <OptionButton key={v.id} active={v.id === selected.id} soldOut={v.stock === 0} onClick={() => onSelect(v)}>
            {v.name}
          </OptionButton>
        ))}
      </OptionGroup>
    );
  }

  // Pick the variant with this color + storage. If that combination doesn't
  // exist, take the first variant that has the value the user just clicked.
  function choose(color: string | null, storage: string | null, changed: "color" | "storage") {
    const exact = variants.find((v) => v.color === color && v.storage === storage);
    const fallback = variants.find((v) => (changed === "color" ? v.color === color : v.storage === storage));
    const next = exact ?? fallback;
    if (next) onSelect(next);
  }

  return (
    <div className="space-y-4">
      {colors.length > 0 && (
        <OptionGroup label="Color" value={selected.color}>
          {colors.map((color) => {
            const match = variants.find((v) => v.color === color && v.storage === selected.storage);
            return (
              <OptionButton
                key={color}
                active={color === selected.color}
                soldOut={match?.stock === 0}
                onClick={() => choose(color, selected.storage, "color")}
              >
                {color}
              </OptionButton>
            );
          })}
        </OptionGroup>
      )}
      {storages.length > 0 && (
        <OptionGroup label="Storage" value={selected.storage}>
          {storages.map((storage) => {
            const match = variants.find((v) => v.storage === storage && v.color === selected.color);
            return (
              <OptionButton
                key={storage}
                active={storage === selected.storage}
                soldOut={match?.stock === 0}
                unavailable={colors.length > 0 && !match}
                onClick={() => choose(selected.color, storage, "storage")}
              >
                {storage}
              </OptionButton>
            );
          })}
        </OptionGroup>
      )}
    </div>
  );
}

function OptionGroup({ label, value, children }: { label: string; value: string | null; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-2 text-sm text-zinc-600">
        {label}: <span className="font-semibold text-zinc-900">{value ?? "-"}</span>
      </p>
      <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
        {children}
      </div>
    </div>
  );
}

type OptionButtonProps = {
  active: boolean;
  soldOut?: boolean; // this option exists but has no stock
  unavailable?: boolean; // this option doesn't exist in the selected color
  onClick: () => void;
  children: React.ReactNode;
};

function OptionButton({ active, soldOut, unavailable, onClick, children }: OptionButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      title={soldOut ? "Out of stock" : unavailable ? "Not available in this color" : undefined}
      className={`rounded-lg border px-3 py-2 text-sm font-medium transition ${
        active
          ? "border-blue-600 bg-blue-50 ring-1 ring-blue-600"
          : "border-zinc-300 bg-white hover:border-zinc-500"
      } ${
        soldOut || unavailable
          ? "border-dashed text-zinc-400 line-through"
          : active
            ? "text-blue-700"
            : "text-zinc-800"
      }`}
    >
      {children}
    </button>
  );
}
