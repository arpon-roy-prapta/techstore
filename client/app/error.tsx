"use client";

// Shown when something crashes while a page is drawing. "Try again" re-draws it.
import Link from "next/link";
import { useEffect } from "react";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error); // visible in the browser console for debugging
  }, [error]);

  return (
    <div className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center gap-3 px-4 py-24 text-center">
      <p className="text-6xl font-bold text-red-500">Oops</p>
      <h1 className="text-2xl font-bold text-zinc-900">Something went wrong</h1>
      <p className="text-zinc-500">We hit an unexpected problem. Your data is safe. Please try again.</p>
      <div className="mt-2 flex gap-2">
        <button onClick={reset} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
          Try again
        </button>
        <Link href="/" className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50">
          Go to the home page
        </Link>
      </div>
    </div>
  );
}