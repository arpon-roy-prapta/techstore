"use client";

// Product photos: a big image with thumbnails under it.
// - Desktop: hover over the big image to zoom in where the mouse is.
// - Click (or tap) the big image to open it full screen; arrows / Esc work there.
import { useEffect, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, X, ZoomIn } from "lucide-react";

type Img = { id: string; url: string; altText: string | null };

export default function ImageGallery({ images, title }: { images: Img[]; title: string }) {
  const [active, setActive] = useState(0);
  const [zoomAt, setZoomAt] = useState<{ x: number; y: number } | null>(null);
  const [fullScreen, setFullScreen] = useState(false);

  const count = images.length;
  const go = (i: number) => setActive((i + count) % count);

  // Keyboard controls while full screen is open
  useEffect(() => {
    if (!fullScreen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setFullScreen(false);
      if (e.key === "ArrowRight") setActive((i) => (i + 1) % count);
      if (e.key === "ArrowLeft") setActive((i) => (i - 1 + count) % count);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fullScreen, count]);

  if (count === 0) {
    return <div className="flex aspect-square items-center justify-center rounded-2xl bg-zinc-100 text-zinc-400">No image</div>;
  }

  const image = images[active];

  return (
    <div>
      {/* Main image */}
      <button
        type="button"
        onClick={() => setFullScreen(true)}
        onMouseMove={(e) => {
          const box = e.currentTarget.getBoundingClientRect();
          setZoomAt({ x: ((e.clientX - box.left) / box.width) * 100, y: ((e.clientY - box.top) / box.height) * 100 });
        }}
        onMouseLeave={() => setZoomAt(null)}
        className="group relative block aspect-square w-full cursor-zoom-in overflow-hidden rounded-2xl border border-zinc-200 bg-white"
        aria-label="Open image full screen"
      >
        <Image
          src={image.url}
          alt={image.altText ?? title}
          fill
          preload // the main photo is the biggest thing on the page, so start downloading it early
          fetchPriority="high"
          sizes="(min-width: 1024px) 50vw, 100vw"
          className="object-contain transition-transform duration-150"
          style={zoomAt ? { transform: "scale(2)", transformOrigin: `${zoomAt.x}% ${zoomAt.y}%` } : undefined}
        />
        <span className="absolute bottom-3 right-3 flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-xs text-zinc-600 shadow-sm">
          <ZoomIn className="h-3.5 w-3.5" /> Hover to zoom, click to enlarge
        </span>
      </button>

      {/* Thumbnails */}
      {count > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto">
          {images.map((img, i) => (
            <button
              key={img.id}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`Show image ${i + 1}`}
              aria-current={i === active}
              className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 bg-white sm:h-20 sm:w-20 ${
                i === active ? "border-blue-600" : "border-zinc-200 hover:border-zinc-400"
              }`}
            >
              <Image src={img.url} alt="" fill sizes="80px" className="object-contain" />
            </button>
          ))}
        </div>
      )}

      {/* Full screen view */}
      {fullScreen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`${title} images`}
          onClick={() => setFullScreen(false)}
        >
          <button
            className="absolute right-4 top-4 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
            aria-label="Close"
            onClick={() => setFullScreen(false)}
          >
            <X className="h-6 w-6" />
          </button>
          <div className="relative h-full max-h-[85vh] w-full max-w-4xl" onClick={(e) => e.stopPropagation()}>
            <Image src={image.url} alt={image.altText ?? title} fill sizes="100vw" className="object-contain" />
          </div>
          {count > 1 && (
            <>
              <button
                className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-3 text-white hover:bg-white/20"
                aria-label="Previous image"
                onClick={(e) => {
                  e.stopPropagation();
                  go(active - 1);
                }}
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <button
                className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-3 text-white hover:bg-white/20"
                aria-label="Next image"
                onClick={(e) => {
                  e.stopPropagation();
                  go(active + 1);
                }}
              >
                <ChevronRight className="h-6 w-6" />
              </button>
              <p className="absolute bottom-4 text-sm text-white/70">
                {active + 1} / {count}
              </p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
