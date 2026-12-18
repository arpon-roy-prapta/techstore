"use client";

// Big rotating banner at the top of the home page.
// Slides change every 5 seconds; hovering pauses it; dots and arrows let the user choose.
import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Cpu, Laptop, Smartphone } from "lucide-react";

const slides = [
  {
    eyebrow: "Smart PC Builder",
    title: "Build your dream PC, without the guesswork",
    text: "Pick parts slot by slot. We check socket, RAM, size and power compatibility for you.",
    cta: "Start building",
    href: "/pc-builder",
    icon: Cpu,
    bg: "from-blue-700 via-blue-600 to-indigo-600",
  },
  {
    eyebrow: "New flagships",
    title: "iPhone 17, Galaxy S25 and more",
    text: "Official warranty phones from trusted sellers, with cash on delivery.",
    cta: "Shop phones",
    href: "/products?category=phones",
    icon: Smartphone,
    bg: "from-zinc-900 via-zinc-800 to-zinc-700",
  },
  {
    eyebrow: "Gaming laptops",
    title: "RTX gaming laptops from ৳98,000",
    text: "High refresh screens and RTX graphics from ASUS, Lenovo, MSI and HP.",
    cta: "Browse gaming laptops",
    href: "/products?category=gaming-laptops",
    icon: Laptop,
    bg: "from-emerald-700 via-teal-600 to-cyan-600",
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
            className={`flex min-h-[260px] w-full shrink-0 items-center bg-gradient-to-r ${s.bg} px-6 py-10 sm:min-h-[320px] sm:px-12`}
            aria-hidden={i !== index}
          >
            <div className="max-w-xl text-white">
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
            <s.icon className="ml-auto hidden h-40 w-40 text-white/15 md:block" strokeWidth={1} />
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
