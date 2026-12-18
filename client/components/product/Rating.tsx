import { Star } from "lucide-react";

// Five stars, filled according to the rating (rounded to the nearest whole star)
export default function Rating({ value, count, size = "sm" }: { value: number; count?: number; size?: "sm" | "md" }) {
  const rounded = Math.round(value);
  const icon = size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4";
  return (
    <div className="flex items-center gap-1" aria-label={`Rated ${value.toFixed(1)} out of 5`}>
      <div className="flex">
        {[1, 2, 3, 4, 5].map((i) => (
          <Star key={i} className={`${icon} ${i <= rounded ? "fill-amber-400 text-amber-400" : "fill-zinc-200 text-zinc-200"}`} />
        ))}
      </div>
      {count !== undefined && <span className="text-xs text-zinc-500">({count})</span>}
    </div>
  );
}
