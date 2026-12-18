"use client";

// Write or edit a review: 1-5 stars (clickable), an optional title and the text.
import { useState } from "react";
import { Star } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { Alert, Button } from "@/components/ui";

export type ReviewSummary = {
  rating: number;
  reviewCount: number;
  ratingBreakdown: { stars: number; count: number }[];
};

type Existing = { rating: number; title: string | null; comment: string | null } | null;

type Props = {
  slug: string;
  existing: Existing;
  onSaved: (summary: ReviewSummary) => void;
  onCancel: () => void;
};

const LABELS = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];

export default function ReviewForm({ slug, existing, onSaved, onCancel }: Props) {
  const [rating, setRating] = useState(existing?.rating ?? 0);
  const [hover, setHover] = useState(0);
  const [title, setTitle] = useState(existing?.title ?? "");
  const [comment, setComment] = useState(existing?.comment ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!rating) {
      setErrors({ rating: "Choose 1 to 5 stars" });
      return;
    }
    setSaving(true);
    setErrors({});
    setError("");
    try {
      const summary = await api<ReviewSummary>(`/products/${slug}/review`, {
        method: "PUT",
        body: { rating, title, comment },
      });
      onSaved(summary);
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fieldErrors);
        setError(Object.keys(err.fieldErrors).length ? "" : err.message);
      } else {
        setError("Could not save your review.");
      }
    } finally {
      setSaving(false);
    }
  }

  const shown = hover || rating;

  return (
    <form onSubmit={submit} className="space-y-4 rounded-2xl border border-zinc-200 bg-zinc-50 p-4">
      <fieldset>
        <legend className="mb-1 text-sm font-medium text-zinc-700">Your rating</legend>
        <div className="flex items-center gap-1" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setRating(n)}
              onMouseEnter={() => setHover(n)}
              aria-label={`${n} star${n > 1 ? "s" : ""}`}
              aria-pressed={rating === n}
              className="rounded p-0.5"
            >
              <Star className={`h-7 w-7 ${n <= shown ? "fill-amber-400 text-amber-400" : "text-zinc-300"}`} />
            </button>
          ))}
          <span className="ml-2 text-sm text-zinc-600">{LABELS[shown]}</span>
        </div>
        {errors.rating && <p className="mt-1 text-sm text-red-600">{errors.rating}</p>}
      </fieldset>

      <label className="block text-sm">
        <span className="mb-1 block font-medium text-zinc-700">Title (optional)</span>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={100}
          placeholder="e.g. Great value for gaming"
          className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2"
        />
        {errors.title && <span className="mt-1 block text-red-600">{errors.title}</span>}
      </label>

      <label className="block text-sm">
        <span className="mb-1 block font-medium text-zinc-700">Your review</span>
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={4}
          maxLength={2000}
          placeholder="What did you like or dislike? How do you use it?"
          className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2"
        />
        {errors.comment && <span className="mt-1 block text-red-600">{errors.comment}</span>}
      </label>

      {error && <Alert type="error">{error}</Alert>}

      <div className="flex gap-2">
        <Button type="submit" loading={saving}>
          {existing ? "Save changes" : "Post review"}
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
