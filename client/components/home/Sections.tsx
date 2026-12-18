// Building blocks of the home page.
import Link from "next/link";
import {
  ArrowRight,
  Box,
  CircuitBoard,
  Cpu,
  Gpu,
  HardDrive,
  Headphones,
  Laptop,
  MemoryStick,
  PlugZap,
  ShieldCheck,
  Smartphone,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { ProductCard as Product } from "@/lib/types";
import ProductCard, { ProductCardSkeleton } from "@/components/product/ProductCard";

// Section title with an optional "See all" link
export function SectionHeader({ title, subtitle, href }: { title: string; subtitle?: string; href?: string }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <div>
        <h2 className="text-xl font-bold text-zinc-900 sm:text-2xl">{title}</h2>
        {subtitle && <p className="text-sm text-zinc-500">{subtitle}</p>}
      </div>
      {href && (
        <Link href={href} className="flex shrink-0 items-center gap-1 text-sm font-medium text-blue-600 hover:underline">
          See all <ArrowRight className="h-4 w-4" />
        </Link>
      )}
    </div>
  );
}

// ---------------- Shop by category ----------------
const categoryIcons: Record<string, LucideIcon> = {
  phones: Smartphone,
  laptops: Laptop,
  cpus: Cpu,
  motherboards: CircuitBoard,
  ram: MemoryStick,
  gpus: Gpu,
  "power-supplies": PlugZap,
  cases: Box,
  storage: HardDrive,
  accessories: Headphones,
};

export type HomeCategory = { name: string; slug: string; productCount: number };

export function CategoryGrid({ categories }: { categories: HomeCategory[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
      {categories.map((c) => {
        const Icon = categoryIcons[c.slug] ?? Box;
        return (
          <Link
            key={c.slug}
            href={`/products?category=${c.slug}`}
            className="group flex flex-col items-center gap-2 rounded-2xl border border-zinc-200 bg-white p-4 text-center transition hover:border-blue-300 hover:shadow-md"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition group-hover:bg-blue-600 group-hover:text-white">
              <Icon className="h-6 w-6" />
            </span>
            <span className="text-sm font-semibold text-zinc-900">{c.name}</span>
            <span className="text-xs text-zinc-500">{c.productCount} products</span>
          </Link>
        );
      })}
    </div>
  );
}

// ---------------- A row of product cards ----------------
// Scrolls sideways on phones, a 4-column grid on bigger screens.
export function ProductRow({ products }: { products: Product[] | undefined }) {
  const items = products ?? null;
  return (
    <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-4 sm:overflow-visible sm:px-0 lg:grid-cols-4">
      {items
        ? items.map((p) => (
            <div key={p.id} className="w-[46%] shrink-0 snap-start sm:w-auto">
              <ProductCard product={p} />
            </div>
          ))
        : Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="w-[46%] shrink-0 sm:w-auto">
              <ProductCardSkeleton />
            </div>
          ))}
    </div>
  );
}

// ---------------- Top brands ----------------
export type HomeBrand = { name: string; slug: string; productCount: number };

export function BrandStrip({ brands }: { brands: HomeBrand[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
      {brands.map((b) => (
        <Link
          key={b.slug}
          href={`/products?brand=${b.slug}`}
          className="flex flex-col items-center justify-center rounded-2xl border border-zinc-200 bg-white px-3 py-5 transition hover:border-blue-300 hover:shadow-md"
        >
          <span className="text-lg font-bold tracking-tight text-zinc-800">{b.name}</span>
          <span className="text-xs text-zinc-500">{b.productCount} products</span>
        </Link>
      ))}
    </div>
  );
}

// ---------------- PC Builder promotion ----------------
export function PcBuilderBanner() {
  const checks = ["CPU and motherboard socket", "RAM type", "Case size and GPU length", "Power supply wattage"];
  return (
    <section className="overflow-hidden rounded-3xl bg-zinc-900 text-white">
      <div className="grid gap-8 p-6 sm:p-10 md:grid-cols-2 md:items-center">
        <div>
          <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-blue-400">
            <Zap className="h-4 w-4" /> Smart PC Builder
          </p>
          <h2 className="mt-2 text-2xl font-bold sm:text-3xl">Pick the parts. We make sure they fit.</h2>
          <p className="mt-3 text-sm text-zinc-300">
            Choose a CPU, motherboard, RAM, GPU, storage, PSU and case. Incompatible parts are filtered out, and you see
            the live total price and estimated wattage as you go.
          </p>
          <Link
            href="/pc-builder"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-blue-600 px-5 py-2.5 text-sm font-semibold hover:bg-blue-500"
          >
            Open the PC Builder <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2">
          {checks.map((c) => (
            <li key={c} className="flex items-center gap-3 rounded-2xl bg-white/5 p-4 text-sm">
              <ShieldCheck className="h-5 w-5 shrink-0 text-green-400" /> {c}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
