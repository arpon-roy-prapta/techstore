"use client";

// Loads data from our API and re-loads whenever `path` changes.
//
//   const { data, error, loading, reload } = useApi<{ products: ProductCard[] }>(`/products?${query}`);
//
// While a new path is loading, `data` still holds the previous result, so a
// page can keep showing the old list (faded) instead of an empty screen.
import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "./api";

type Result<T> = { path: string; data?: T; error?: string };

export function useApi<T>(path: string | null) {
  const [result, setResult] = useState<Result<T> | null>(null);
  const [attempt, setAttempt] = useState(0); // bumping this re-runs the request

  useEffect(() => {
    if (!path) return;
    let cancelled = false; // ignore answers that arrive after the path changed
    api<T>(path)
      .then((data) => !cancelled && setResult({ path, data }))
      .catch((err) => {
        if (!cancelled) setResult({ path, error: err instanceof ApiError ? err.message : "Something went wrong." });
      });
    return () => {
      cancelled = true;
    };
  }, [path, attempt]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  const isCurrent = result?.path === path;
  return {
    data: result?.data, // may be from the previous path while loading
    error: isCurrent ? result?.error : undefined,
    loading: !!path && !isCurrent,
    reload,
  };
}
