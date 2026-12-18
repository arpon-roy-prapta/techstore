"use client";

// Reviews: average rating with a 5-to-1 star breakdown, then the reviews, 5 per page.
import { useState } from "react";
import { useApi } from "@/lib/useApi";
import type { Pagination as PageInfo, Review } from "@/lib/types";
import Rating from "./Rating";
import { Alert } from "@/components/ui";

type Props = {
  slug: string;
  rating: number;
  reviewCount: number;
  breakdown: { stars: number; count: number }[];
};

export default function ReviewsSection({ slug, rating, reviewCount, breakdown }: Props) {
  const [page, setPage] = useState(1);
  const { data, error, loading } = useApi<{ reviews: Review[]; pagination: PageInfo }>(
    reviewCount > 0 ? `/products/${slug}/reviews?page=${page}` : null,
  );

  return (
    <div className="grid gap-8 md:grid-cols-[280px_1fr]">
      {/* Summary */}
      <div>
        <div className="flex items-end gap-3">
          <span className="text-5xl font-bold text-zinc-900">{reviewCount ? rating.toFixed(1) : "-"}</span>
          <span className="pb-1.5 text-sm text-zinc-500">out of 5</span>
        </div>
        <div className="mt-2">
          <Rating value={rating} size="md" />
        </div>
        <p className="mt-1 text-sm text-zinc-500">
          {reviewCount === 1 ? "Based on 1 review" : `Based on ${reviewCount} reviews`}
        </p>

        <ul className="mt-5 space-y-2">
          {breakdown.map(({ stars, count }) => {
            const percent = reviewCount ? Math.round((count / reviewCount) * 100) : 0;
            return (
              <li key={stars} className="flex items-center gap-2 text-sm">
                <span className="w-12 text-zinc-600">{stars} star</span>
                <div
                  className="h-2.5 flex-1 overflow-hidden rounded-full bg-zinc-200"
                  role="img"
                  aria-label={`${stars} star: ${count} reviews`}
                >
                  <div className="h-full rounded-full bg-amber-400" style={{ width: `${percent}%` }} />
                </div>
                <span className="w-8 text-right text-zinc-500">{count}</span>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Review list */}
      <div>
        {reviewCount === 0 && (
          <p className="rounded-xl border border-dashed border-zinc-300 p-6 text-center text-sm text-zinc-500">
            No reviews yet. Customers who buy this product can review it after delivery.
          </p>
        )}
        {error && <Alert type="error">{error}</Alert>}
        {reviewCount > 0 && !data && !error && <p className="text-sm text-zinc-500">Loading reviews…</p>}

        <ul className={`divide-y divide-zinc-100 ${loading ? "opacity-60" : ""}`}>
          {data?.reviews.map((r) => (
            <li key={r.id} className="py-4 first:pt-0">
              <div className="flex flex-wrap items-center gap-2">
                <Rating value={r.rating} />
                {r.title && <span className="font-semibold text-zinc-900">{r.title}</span>}
              </div>
              {r.comment && <p className="mt-1.5 text-sm text-zinc-700">{r.comment}</p>}
              <p className="mt-1.5 text-xs text-zinc-500">
                {r.author} ·{" "}
                {new Date(r.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
              </p>
            </li>
          ))}
        </ul>

        {data && data.pagination.totalPages > 1 && (
          <div className="mt-4 flex items-center gap-3 text-sm">
            <button
              className="rounded-lg border border-zinc-300 px-3 py-1.5 disabled:text-zinc-300"
              disabled={page <= 1 || loading}
              onClick={() => setPage(page - 1)}
            >
              Newer
            </button>
            <span className="text-zinc-500">
              Page {data.pagination.page} of {data.pagination.totalPages}
            </span>
            <button
              className="rounded-lg border border-zinc-300 px-3 py-1.5 disabled:text-zinc-300"
              disabled={page >= data.pagination.totalPages || loading}
              onClick={() => setPage(page + 1)}
            >
              Older
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
