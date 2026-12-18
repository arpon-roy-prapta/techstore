"use client";

// On phones the filters slide in from the left, over the page.
import { X } from "lucide-react";

export default function FilterDrawer({
  open,
  onClose,
  resultCount,
  children,
}: {
  open: boolean;
  onClose: () => void;
  resultCount: number | null;
  children: React.ReactNode;
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Filters">
      {/* Dark background; tapping it closes the drawer */}
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />

      <div className="absolute inset-y-0 left-0 flex w-[85%] max-w-sm flex-col bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-3">
          <h2 className="text-base font-semibold text-zinc-900">Filters</h2>
          <button onClick={onClose} aria-label="Close filters" className="rounded-lg p-2 text-zinc-600 hover:bg-zinc-100">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-4">{children}</div>
        <div className="border-t border-zinc-200 p-4">
          <button onClick={onClose} className="w-full rounded-lg bg-blue-600 py-2.5 text-sm font-medium text-white hover:bg-blue-700">
            {resultCount === null ? "Show results" : `Show ${resultCount} product${resultCount === 1 ? "" : "s"}`}
          </button>
        </div>
      </div>
    </div>
  );
}
