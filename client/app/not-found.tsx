import Link from "next/link";

// Shown for any URL that doesn't exist
export default function NotFound() {
  return (
    <div className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center gap-3 px-4 py-24 text-center">
      <p className="text-6xl font-bold text-blue-600">404</p>
      <h1 className="text-2xl font-bold text-zinc-900">Page not found</h1>
      <p className="text-zinc-500">The page you are looking for doesn&apos;t exist or was moved.</p>
      <Link href="/" className="mt-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
        Go to the home page
      </Link>
    </div>
  );
}
