"use client";

// What the home page shows: hero slider, categories, deals, new arrivals,
// top brands and the PC Builder banner.
//
// Normally app/page.tsx loads the data on the server and passes it in as
// `initialData`, so the products are already in the HTML and appear at once.
// If the server could not reach the API, initialData is null and we fall back
// to loading GET /api/home here in the browser (with a "Try again" button).
import { PackageCheck, ShieldCheck, Truck } from "lucide-react";
import { useApi } from "@/lib/useApi";
import type { ProductCard } from "@/lib/types";
import HeroSlider from "@/components/home/HeroSlider";
import {
  BrandStrip,
  CategoryGrid,
  PcBuilderBanner,
  ProductRow,
  SectionHeader,
  type HomeBrand,
  type HomeCategory,
} from "@/components/home/Sections";
import { Alert, Button } from "@/components/ui";

export type HomeData = {
  categories: HomeCategory[];
  deals: ProductCard[];
  newArrivals: ProductCard[];
  topBrands: HomeBrand[];
};

const promises = [
  { icon: Truck, title: "Delivery across Bangladesh", text: "Cash on delivery available" },
  { icon: ShieldCheck, title: "Official warranty", text: "From approved sellers only" },
  { icon: PackageCheck, title: "Track every order", text: "From packed to delivered" },
];

export default function HomeView({ initialData }: { initialData: HomeData | null }) {
  // Only ask the API from the browser when the server did not give us the data
  const fallback = useApi<HomeData>(initialData ? null : "/home");
  const data = initialData ?? fallback.data;
  const { error, reload } = fallback;

  return (
    <div className="mx-auto w-full max-w-7xl space-y-12 px-4 py-6 sm:py-8">
      <HeroSlider />

      {/* Why shop here */}
      <div className="grid gap-3 sm:grid-cols-3">
        {promises.map(({ icon: Icon, title, text }) => (
          <div key={title} className="flex items-center gap-3 rounded-2xl border border-zinc-200 bg-white p-4">
            <Icon className="h-8 w-8 shrink-0 text-blue-600" />
            <div>
              <p className="text-sm font-semibold text-zinc-900">{title}</p>
              <p className="text-xs text-zinc-500">{text}</p>
            </div>
          </div>
        ))}
      </div>

      {error && (
        <div className="space-y-3">
          <Alert type="error">{error}</Alert>
          <Button variant="secondary" onClick={reload}>
            Try again
          </Button>
        </div>
      )}

      <section>
        <SectionHeader title="Shop by category" />
        {data ? (
          <CategoryGrid categories={data.categories} />
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
            {Array.from({ length: 10 }, (_, i) => (
              <div key={i} className="h-32 animate-pulse rounded-2xl bg-zinc-100" />
            ))}
          </div>
        )}
      </section>

      <section>
        <SectionHeader title="Today's deals" subtitle="Biggest discounts right now" href="/products?onSale=1" />
        <ProductRow products={data?.deals} />
      </section>

      <PcBuilderBanner />

      <section>
        <SectionHeader title="New arrivals" subtitle="Just added to the store" href="/products?sort=newest" />
        <ProductRow products={data?.newArrivals} />
      </section>

      <section>
        <SectionHeader title="Top brands" />
        {data ? <BrandStrip brands={data.topBrands} /> : <div className="h-40 animate-pulse rounded-2xl bg-zinc-100" />}
      </section>
    </div>
  );
}
