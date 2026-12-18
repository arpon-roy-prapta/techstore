"use client";

// Last safety net: used if the page frame itself (navbar, layout) crashes.
// It must draw its own <html> and <body>.
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", textAlign: "center", padding: "6rem 1rem" }}>
        <h1 style={{ fontSize: "1.5rem" }}>Something went wrong</h1>
        <p style={{ color: "#71717a" }}>Please reload the page.</p>
        <button
          onClick={reset}
          style={{ marginTop: "1rem", padding: "0.5rem 1rem", background: "#2563eb", color: "white", border: 0, borderRadius: 8 }}
        >
          Try again
        </button>
      </body>
    </html>
  );
}