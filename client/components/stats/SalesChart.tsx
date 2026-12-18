"use client";

// Bar chart of sales per day for the last 30 days, drawn as plain SVG
// (no chart library). Hover or tap a bar to see that day's numbers.
import { useState } from "react";
import { formatPrice } from "@/lib/format";

export type DayPoint = { date: string; sales: number; orders: number };

const W = 600; // drawing size; the SVG scales to the card's width
const H = 200;
const PAD = { top: 12, right: 8, bottom: 24, left: 8 };

// 12000 -> "12k", 1250000 -> "1.3M" (short labels for the axis)
function short(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (n >= 1000) return `${Math.round(n / 1000)}k`;
  return String(Math.round(n));
}
const dayLabel = (date: string) =>
  new Date(`${date}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

export default function SalesChart({ data }: { data: DayPoint[] }) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(...data.map((d) => d.sales), 1);
  const total = data.reduce((s, d) => s + d.sales, 0);
  const orders = data.reduce((s, d) => s + d.orders, 0);

  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const slot = plotW / data.length;
  const barW = Math.max(2, slot * 0.7);
  const shown = active != null ? data[active] : null;

  return (
    <div>
      {/* The number in focus: the hovered day, or the 30-day total */}
      <div className="mb-3 flex flex-wrap items-baseline gap-x-3">
        <p className="text-2xl font-bold text-zinc-900">{formatPrice(shown ? shown.sales : total)}</p>
        <p className="text-sm text-zinc-500">
          {shown
            ? `${dayLabel(shown.date)} · ${shown.orders} order${shown.orders === 1 ? "" : "s"}`
            : `last 30 days · ${orders} order${orders === 1 ? "" : "s"}`}
        </p>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-48 w-full"
        role="img"
        aria-label={`Sales per day for the last 30 days, ${formatPrice(total)} in total`}
        onMouseLeave={() => setActive(null)}
      >
        {/* Gridlines at half and full height, labelled */}
        {[0.5, 1].map((f) => {
          const y = PAD.top + plotH * (1 - f);
          return (
            <g key={f}>
              <line x1={PAD.left} x2={W - PAD.right} y1={y} y2={y} stroke="#e4e4e7" strokeDasharray="3 3" />
              <text x={W - PAD.right} y={y - 3} textAnchor="end" className="fill-zinc-400 text-[10px]">
                ৳{short(max * f)}
              </text>
            </g>
          );
        })}
        <line x1={PAD.left} x2={W - PAD.right} y1={PAD.top + plotH} y2={PAD.top + plotH} stroke="#d4d4d8" />

        {data.map((d, i) => {
          const h = (d.sales / max) * plotH;
          const x = PAD.left + i * slot + (slot - barW) / 2;
          return (
            <g key={d.date} onMouseEnter={() => setActive(i)} onClick={() => setActive(i)}>
              {/* invisible full-height target, so thin bars are easy to hover */}
              <rect x={PAD.left + i * slot} y={PAD.top} width={slot} height={plotH} fill="transparent" />
              <rect
                x={x}
                y={PAD.top + plotH - Math.max(h, d.sales > 0 ? 2 : 0)}
                width={barW}
                height={Math.max(h, d.sales > 0 ? 2 : 0)}
                rx={2}
                className={active === i ? "fill-blue-700" : "fill-blue-500"}
              >
                <title>{`${dayLabel(d.date)}: ${formatPrice(d.sales)} (${d.orders} orders)`}</title>
              </rect>
              {/* a date label every 5 days, and on the last day */}
              {(i % 5 === 0 || i === data.length - 1) && (
                <text x={PAD.left + i * slot + slot / 2} y={H - 6} textAnchor="middle" className="fill-zinc-500 text-[10px]">
                  {dayLabel(d.date)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
