"use client";

// Big rotating banner at the top of the home page.
// Slides change every 5 seconds; hovering pauses it; dots and arrows let the user choose.
// Each slide shows a real product photo from our Cloudinary demo images
// (credits in docs/IMAGE_CREDITS.md). next/image + lib/imageLoader.ts ask
// Cloudinary for a small WebP/AVIF copy that fits the screen, so the banner stays fast.
import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

const CLOUDINARY = "https://res.cloudinary.com/gnslefgs/image/upload";

const slides = [
  {
    eyebrow: "Smart PC Builder",
    title: "Build your dream PC, without the guesswork",
    text: "Pick parts slot by slot. We check socket, RAM, size and power compatibility for you.",
    cta: "Start building",
    href: "/pc-builder",
    image: `${CLOUDINARY}/v1797640710/techstore/seed/asus-rog-strix-geforce-rtx-4090-oc-24gb-graphics-card.jpg`,
    alt: "ASUS ROG Strix GeForce RTX 4090 graphics card",
    bg: "from-blue-700 via-blue-600 to-indigo-600",
    fade: "md:from-blue-600", // the photo fades into the slide colour on wide screens
  },
  {
    eyebrow: "New flagships",
    title: "iPhone 17, Galaxy S25 and more",
    text: "Official warranty phones from trusted sellers, with cash on delivery.",
    cta: "Shop phones",
    href: "/products?category=phones",
    image: `${CLOUDINARY}/v1797640803/techstore/seed/apple-iphone-17-pro.jpg`,
    alt: "Apple iPhone 17 Pro",
    bg: "from-zinc-900 via-zinc-800 to-zinc-700",
    fade: "md:from-zinc-800", // the photo fades into the slide colour on wide screens
  },
  {
    eyebrow: "Gaming laptops",
    title: "RTX gaming laptops from ৳98,000",
    text: "High refresh screens and RTX graphics from ASUS, Lenovo, MSI and HP.",
    cta: "Browse gaming laptops",
    href: "/products?category=gaming-laptops",
    image: `${CLOUDINARY}/v1797640692/techstore/seed/asus-rog-strix-g16-gaming-laptop.jpg`,
    alt: "ASUS ROG Strix G16 gaming laptop",
    bg: "from-emerald-700 via-teal-600 to-cyan-600",
    fade: "md:from-teal-600", // the photo fades into the slide colour on wide screens
  },
];

export default function HeroSlider() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  // Move to the next slide every 5 seconds (unless paused)
  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % slides.length), 5000);
    return () => clearInterval(timer);
  }, [paused]);

  const go = (i: number) => setIndex((i + slides.length) % slides.length);

  return (
    <section
      className="relative overflow-hidden rounded-3xl"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-roledescription="carousel"
      aria-label="Featured"
    >
      <div className="flex transition-transform duration-700 ease-out" style={{ transform: `translateX(-${index * 100}%)` }}>
        {slides.map((s, i) => (
          <div
            key={s.title}
            className={`relative flex min-h-[260px] w-full shrink-0 items-center bg-gradient-to-r ${s.bg} px-6 py-10 sm:min-h-[320px] sm:px-12`}
            aria-hidden={i !== index}
          >
            {/* Product photo: fills the whole slide on phones, the right half on wider screens */}
            <div className="absolute inset-0 md:left-1/2">
              <Image
                src={s.image}
                alt={s.alt}
                fill
                sizes="(min-width: 1280px) 640px, (min-width: 768px) 50vw, 100vw"
                className="object-cover"
                // The first slide is seen straight away, so download it early and with high priority.
                // The other slides load lazily, just before they slide in.
                preload={i === 0}
                fetchPriority={i === 0 ? "high" : "auto"}
                loading={i === 0 ? "eager" : "lazy"}
              />
              {/* Darken the photo on phones so the text stays readable; fade its left edge on wide screens */}
              <div
                className={`absolute inset-0 bg-black/60 md:bg-transparent md:bg-gradient-to-r ${s.fade} md:via-transparent md:to-transparent`}
              />
            </div>

            <div className="relative max-w-xl text-white">
              <p className="text-sm font-semibold uppercase tracking-wider text-white/70">{s.eyebrow}</p>
              <h2 className="mt-2 text-2xl font-bold leading-tight sm:text-4xl">{s.title}</h2>
              <p className="mt-3 text-sm text-white/80 sm:text-base">{s.text}</p>
              <Link
                href={s.href}
                tabIndex={i === index ? 0 : -1}
                className="mt-6 inline-block rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-zinc-900 hover:bg-zinc-100"
              >
                {s.cta}
              </Link>
            </div>
          </div>
        ))}
      </div>

      <button
        onClick={() => go(index - 1)}
        aria-label="Previous slide"
        className="absolute left-3 top-1/2 hidden -translate-y-1/2 rounded-full bg-white/20 p-2 text-white backdrop-blur hover:bg-white/30 sm:block"
      >
        <ChevronLeft className="h-5 w-5" />
      </button>
      <button
        onClick={() => go(index + 1)}
        aria-label="Next slide"
        className="absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-full bg-white/20 p-2 text-white backdrop-blur hover:bg-white/30 sm:block"
      >
        <ChevronRight className="h-5 w-5" />
      </button>

      <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-2">
        {slides.map((s, i) => (
          <button
            key={s.title}
            onClick={() => go(i)}
            aria-label={`Show slide ${i + 1}`}
            aria-current={i === index}
            className={`h-2 rounded-full transition-all ${i === index ? "w-6 bg-white" : "w-2 bg-white/50"}`}
          />
        ))}
      </div>
    </section>
  );
}
