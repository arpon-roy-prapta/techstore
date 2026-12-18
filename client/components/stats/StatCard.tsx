// One number on a dashboard: icon, value and label. Links somewhere when href is set.
import Link from "next/link";
import type { LucideIcon } from "lucide-react";

type Props = {
  label: string;
  value: string | number;
  icon: LucideIcon;
  color: string; // e.g. "text-blue-600 bg-blue-50"
  href?: string;
  hint?: string;
};

export default function StatCard({ label, value, icon: Icon, color, href, hint }: Props) {
  const body = (
    <>
      <span className={`inline-flex rounded-lg p-2 ${color}`}>
        <Icon className="h-5 w-5" />
      </span>
      <p className="mt-3 break-words text-xl sm:text-2xl font-bold text-zinc-900">{value}</p>
      <p className="text-sm text-zinc-500">{label}</p>
      {hint && <p className="mt-0.5 text-xs text-zinc-400">{hint}</p>}
    </>
  );
  const className = "block rounded-2xl border border-zinc-200 bg-white p-4";
  return href ? (
    <Link href={href} className={`${className} hover:shadow-md`}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}
