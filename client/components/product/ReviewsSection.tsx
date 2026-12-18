"use client";

// Reviews: average rating with a 5-to-1 star breakdown, the shopper's own
// review (or a "Write a review" button for verified buyers), then the
// reviews, 5 per page, each marked "Verified purchase" when the reviewer
// received the product.
import { useState } from "react";
import { BadgeCheck, Pencil, Trash2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { api, ApiError } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import type { Pagination as PageInfo, Review } from "@/lib/types";
import Rating from "./Rating";
import ReviewForm, { type ReviewSummary } from "./ReviewForm";
import { Alert, Button } from "@/components/ui";

type Props = {
  slug: string;
  rating: number;
  reviewCount: number;
  breakdown: { stars: number; count: number }[];
};

type MyReview = {
  canReview: boolean;
  review: { id: string; rating: number; title: string | null; comment: string | null; createdAt: string } | null;
};

export default function ReviewsSection({ slug, rating, reviewCount, breakdown }: Props) {
  const { user } = useAuth();
  const isShopper = user?.role === "CUSTOMER" || user?.role === "SELLER";

  const [page, setPage] = useState(1);
  // The summary starts from the page data and is replaced after I post a review
  const [summary, setSummary] = useState<ReviewSummary>({ rating, reviewCount, ratingBreakdown: breakdown });
  const [writing, setWriting] = useState(false);
  const [message, setMessage] = useState("");
  const [deleteError, setDeleteError] = useState("");

  const total = summary.reviewCount;
  const list = useApi<{ reviews: Review[]; pagination: PageInfo }>(total > 0 ? `/products/${slug}/reviews?page=${page}` : null);
  const mine = useApi<MyReview>(isShopper ? `/products/${slug}/my-review` : null);

  function afterChange(next: ReviewSummary, text: string) {
    setSummary(next);
    setWriting(false);
    setMessage(text);
    setPage(1);
    list.reload();
    mine.reload();
  }

  async function deleteMine() {
    if (!confirm("Delete your review?")) return;
    setDeleteError("");
    try {
      const next = await api<ReviewSummary>(`/products/${slug}/review`, { method: "DELETE" });
      afterChange(next, "Your review was deleted.");
    } catch (err) {
      setDeleteError(err instanceof ApiError ? err.message : "Could not delete your review.");
    }
  }

  const myReview = mine.data?.review ?? null;

  return (
    <div className="grid gap-8 md:grid-cols-[280px_1fr]">
      {/* Summary */}
      <div>
        <div className="flex items-end gap-3">
          <span className="text-5xl font-bold text-zinc-900">{total ? summary.rating.toFixed(1) : "-"}</span>
          <span className="pb-1.5 text-sm text-zinc-500">out of 5</span>
        </div>
        <div className="mt-2">
          <Rating value={summary.rating} size="md" />
        </div>
        <p className="mt-1 text-sm text-zinc-500">{total === 1 ? "Based on 1 review" : `Based on ${total} reviews`}</p>

        <ul className="mt-5 space-y-2">
          {summary.ratingBreakdown.map(({ stars, count }) => {
            const percent = total ? Math.round((count / total) * 100) : 0;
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

      <div className="space-y-4">
        {message && <Alert type="success">{message}</Alert>}

        {/* My review / write a review (shoppers only) */}
        {writing && mine.data ? (
          <ReviewForm
            slug={slug}
            existing={myReview}
            onSaved={(next) => afterChange(next, myReview ? "Your review was updated." : "Thanks! Your review is posted.")}
            onCancel={() => setWriting(false)}
          />
        ) : myReview ? (
          <div className="rounded-2xl border border-blue-200 bg-blue-50/50 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold text-zinc-900">Your review</p>
              <Rating value={myReview.rating} />
              <div className="ml-auto flex gap-1">
                <Button variant="ghost" onClick={() => setWriting(true)}>
                  <Pencil className="h-4 w-4" /> Edit
                </Button>
                <Button variant="ghost" className="text-red-600" onClick={deleteMine}>
                  <Trash2 className="h-4 w-4" /> Delete
                </Button>
              </div>
            </div>
            {myReview.title && <p className="mt-1 font-medium text-zinc-900">{myReview.title}</p>}
            {myReview.comment && <p className="mt-1 text-sm text-zinc-700">{myReview.comment}</p>}
            {deleteError && (
              <div className="mt-2">
                <Alert type="error">{deleteError}</Alert>
              </div>
            )}
          </div>
        ) : mine.data?.canReview ? (
          <div className="flex flex-col gap-3 rounded-2xl border border-zinc-200 p-4 sm:flex-row sm:items-center">
            <p className="flex-1 text-sm text-zinc-600">You bought this product. How do you like it?</p>
            <Button
              onClick={() => {
                setMessage("");
                setWriting(true);
              }}
            >
              Write a review
            </Button>
          </div>
        ) : mine.data ? (
          <p className="text-sm text-zinc-500">You can review this product once an order with it has been delivered to you.</p>
        ) : null}

        {/* Review list */}
        {total === 0 && (
          <p className="rounded-xl border border-dashed border-zinc-300 p-6 text-center text-sm text-zinc-500">
            No reviews yet. Customers who buy this product can review it after delivery.
          </p>
        )}
        {list.error && <Alert type="error">{list.error}</Alert>}
        {total > 0 && !list.data && !list.error && <p className="text-sm text-zinc-500">Loading reviews…</p>}

        <ul className={`divide-y divide-zinc-100 ${list.loading ? "opacity-60" : ""}`}>
          {list.data?.reviews.map((r) => (
            <li key={r.id} className="py-4 first:pt-0">
              <div className="flex flex-wrap items-center gap-2">
                <Rating value={r.rating} />
                {r.title && <span className="font-semibold text-zinc-900">{r.title}</span>}
              </div>
              {r.comment && <p className="mt-1.5 text-sm text-zinc-700">{r.comment}</p>}
              <p className="mt-1.5 flex flex-wrap items-center gap-x-2 text-xs text-zinc-500">
                <span>
                  {r.author} ·{" "}
                  {new Date(r.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                </span>
                {r.verified && (
                  <span className="inline-flex items-center gap-1 font-medium text-green-700">
                    <BadgeCheck className="h-3.5 w-3.5" /> Verified purchase
                  </span>
                )}
              </p>
            </li>
          ))}
        </ul>

        {list.data && list.data.pagination.totalPages > 1 && (
          <div className="flex items-center gap-3 text-sm">
            <button
              className="rounded-lg border border-zinc-300 px-3 py-1.5 disabled:text-zinc-300"
              disabled={page <= 1 || list.loading}
              onClick={() => setPage(page - 1)}
            >
              Newer
            </button>
            <span className="text-zinc-500">
              Page {list.data.pagination.page} of {list.data.pagination.totalPages}
            </span>
            <button
              className="rounded-lg border border-zinc-300 px-3 py-1.5 disabled:text-zinc-300"
              disabled={page >= list.data.pagination.totalPages || list.loading}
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
