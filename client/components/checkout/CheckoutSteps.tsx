// The progress bar at the top of checkout: 1 Address · 2 Payment · 3 Review · 4 Pay
import { Check } from "lucide-react";

export const STEPS = ["Address", "Payment method", "Review", "Pay"] as const;

export default function CheckoutSteps({ current }: { current: number }) {
  return (
    <ol className="flex items-center gap-2 text-xs sm:text-sm">
      {STEPS.map((label, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <li key={label} className="flex flex-1 items-center gap-2">
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-semibold ${
                done ? "bg-blue-600 text-white" : active ? "border-2 border-blue-600 text-blue-600" : "bg-zinc-100 text-zinc-400"
              }`}
              aria-current={active ? "step" : undefined}
            >
              {done ? <Check className="h-4 w-4" /> : i + 1}
            </span>
            <span className={`hidden sm:inline ${active ? "font-semibold text-zinc-900" : "text-zinc-500"}`}>{label}</span>
            {i < STEPS.length - 1 && <span className={`h-px flex-1 ${done ? "bg-blue-600" : "bg-zinc-200"}`} />}
          </li>
        );
      })}
    </ol>
  );
}
