import ApiStatus from "@/components/ApiStatus";

// Temporary home page: confirms the client can talk to the API.
// It will become the real storefront in a later feature.
export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-6 px-4 py-16">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-zinc-900">TechStore</h1>
        <p className="mt-2 text-zinc-600">
          Phones, laptops, PC parts and gadgets, with a Smart PC Builder. Coming soon.
        </p>
      </div>
      <ApiStatus />
    </main>
  );
}
