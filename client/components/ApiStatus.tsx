"use client";

// A small dot in the footer showing whether the API and the database are
// reachable, using GET /api/health.
import { useApi } from "@/lib/useApi";

type Health = { status: "ok" | "degraded"; database: string };

export default function ApiStatus() {
  const { data, error, loading } = useApi<Health>("/health");

  let dot = "bg-zinc-300 animate-pulse";
  let label = "Checking system status…";
  if (error) {
    dot = "bg-red-500";
    label = "Server or database offline"; // 503 (database down) or no answer at all
  } else if (data && !loading) {
    const ok = data.status === "ok";
    dot = ok ? "bg-green-500" : "bg-amber-500";
    label = ok ? "All systems online" : "Database problem";
  }

  return (
    <span className="inline-flex items-center gap-1.5" title={data ? `Database: ${data.database}` : undefined}>
      <span className={`h-2 w-2 rounded-full ${dot}`} />
      {label}
    </span>
  );
}
