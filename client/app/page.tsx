import Link from "next/link";
import ApiStatus from "@/components/ApiStatus";

// Temporary home page. It becomes the real storefront in a later feature.
export default function Home() {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-6 px-4 py-16">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-zinc-900">TechStore</h1>
        <p className="mt-2 text-zinc-600">
          Phones, laptops, PC parts and gadgets, with a Smart PC Builder. The storefront is coming soon.
        </p>
      </div>
      <ApiStatus />
      <Link href="/products" className="text-sm font-medium text-blue-600 hover:underline">
        Browse products
      </Link>
    </div>
  );
}
