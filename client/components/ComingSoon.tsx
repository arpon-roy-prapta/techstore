import Link from "next/link";
import { Construction } from "lucide-react";

// Placeholder for pages that will be built in a later feature
export default function ComingSoon({ title, text }: { title: string; text: string }) {
  return (
    <div className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center gap-3 px-4 py-20 text-center">
      <Construction className="h-12 w-12 text-amber-500" />
      <h1 className="text-2xl font-bold text-zinc-900">{title}</h1>
      <p className="text-zinc-500">{text}</p>
      <Link href="/" className="mt-2 text-sm font-medium text-blue-600 hover:underline">
        Back to the home page
      </Link>
    </div>
  );
}
