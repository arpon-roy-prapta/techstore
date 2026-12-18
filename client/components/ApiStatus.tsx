"use client";

// Shows whether the API and the database are reachable, by calling GET /api/health.
import { useEffect, useState } from "react";
import { API_URL } from "@/lib/api";

type Health = {
  status: "ok" | "degraded";
  api: string;
  database: string;
  timestamp: string;
};

type State =
  | { kind: "loading" }
  | { kind: "done"; health: Health }
  | { kind: "error" };

// Calls the API and turns the answer into a display state.
async function fetchHealth(): Promise<State> {
  try {
    const res = await fetch(`${API_URL}/api/health`, { cache: "no-store" });
    const health: Health = await res.json();
    return { kind: "done", health };
  } catch {
    // Network error: the API server is not running or not reachable
    return { kind: "error" };
  }
}

export default function ApiStatus() {
  const [state, setState] = useState<State>({ kind: "loading" });

  // Check once when the page opens
  useEffect(() => {
    fetchHealth().then(setState);
  }, []);

  // "Recheck" button
  async function recheck() {
    setState({ kind: "loading" });
    setState(await fetchHealth());
  }

  let dot = "bg-zinc-400";
  let label = "Checking API…";
  let detail = "";

  if (state.kind === "error") {
    dot = "bg-red-500";
    label = "API unreachable";
    detail = `Is the server running on ${API_URL}?`;
  } else if (state.kind === "done") {
    const ok = state.health.status === "ok";
    dot = ok ? "bg-green-500" : "bg-amber-500";
    label = ok ? "API online" : "API online, database problem";
    detail = `Database: ${state.health.database}`;
  }

  return (
    <div className="flex items-center gap-4 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
      <span className={`h-3 w-3 shrink-0 rounded-full ${dot} ${state.kind === "loading" ? "animate-pulse" : ""}`} />
      <div className="flex-1">
        <p className="font-medium text-zinc-900">{label}</p>
        {detail && <p className="text-sm text-zinc-500">{detail}</p>}
      </div>
      <button
        onClick={recheck}
        className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm text-zinc-700 hover:bg-zinc-50"
      >
        Recheck
      </button>
    </div>
  );
}
