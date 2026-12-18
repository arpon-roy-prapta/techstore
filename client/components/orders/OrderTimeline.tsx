// The visual timeline: Pending → Confirmed → Packed → Shipped → Delivered,
// with the date each step happened (taken from the status history).
// A cancelled order shows the steps it reached, then a red "Cancelled" step.
import { Check, X } from "lucide-react";
import type { OrderDetail } from "@/lib/types";
import { FLOW, STATUS_LABEL, formatDate } from "./orderStatus";

export default function OrderTimeline({ order }: { order: OrderDetail }) {
  // The date each status was first reached
  const reachedAt = new Map<string, string>();
  for (const h of order.history) if (!reachedAt.has(h.status)) reachedAt.set(h.status, h.createdAt);
  reachedAt.set("PENDING", reachedAt.get("PENDING") ?? order.createdAt); // the order itself = pending

  const cancelled = order.status === "CANCELLED";
  // For a cancelled order, show the normal steps it reached, then "Cancelled"
  const steps = cancelled ? FLOW.filter((s) => reachedAt.has(s)) : FLOW;
  const currentIndex = cancelled ? steps.length - 1 : FLOW.indexOf(order.status);

  const all = cancelled ? [...steps, "CANCELLED" as const] : steps;

  return (
    <ol className="flex flex-col gap-0 sm:flex-row sm:items-start">
      {all.map((status, i) => {
        const isCancel = status === "CANCELLED";
        const done = isCancel || i <= currentIndex;
        const date = reachedAt.get(status);
        return (
          <li key={status} className="relative flex flex-1 gap-3 pb-6 sm:flex-col sm:items-center sm:pb-0 sm:text-center">
            {/* Connecting line to the next step */}
            {i < all.length - 1 && (
              <span
                aria-hidden
                className={`absolute left-[15px] top-8 h-[calc(100%-2rem)] w-0.5 sm:left-[calc(50%+1rem)] sm:top-[15px] sm:h-0.5 sm:w-[calc(100%-2rem)] ${
                  i < currentIndex || (cancelled && i === currentIndex) ? (all[i + 1] === "CANCELLED" ? "bg-red-300" : "bg-blue-600") : "bg-zinc-200"
                }`}
              />
            )}
            <span
              className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                isCancel ? "bg-red-600 text-white" : done ? "bg-blue-600 text-white" : "border-2 border-zinc-300 bg-white text-zinc-400"
              }`}
            >
              {isCancel ? <X className="h-4 w-4" /> : done ? <Check className="h-4 w-4" /> : <span className="text-xs">{i + 1}</span>}
            </span>
            <span className="sm:mt-2">
              <span className={`block text-sm font-medium ${isCancel ? "text-red-700" : done ? "text-zinc-900" : "text-zinc-400"}`}>
                {STATUS_LABEL[status]}
              </span>
              <span className="block text-xs text-zinc-500">{date ? formatDate(date) : "Not yet"}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
