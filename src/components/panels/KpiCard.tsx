"use client";

import type { ReactNode } from "react";
import { clsx } from "clsx";
import { AreaChart, Area, ResponsiveContainer } from "recharts";
import { formatIndianNumber } from "@/lib/utils/format";
import type { Kpi } from "@/types/overview";

/** A card's `icon` is a glyph unless it names one of these line icons. */
const LINE_ICONS: Record<string, ReactNode> = {
  house: (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V21h14V9.5" /><path d="M10 21v-6h4v6" />
    </svg>
  ),
};

export function KpiCard({ kpi, onClick }: { kpi: Kpi; onClick?: () => void }) {
  const isUp = kpi.changePct !== null && kpi.changePct >= 0;
  const trendData = kpi.trend.map((value, i) => ({ i, value }));

  return (
    <div
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={(e) => { if (onClick && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); onClick(); } }}
      className={clsx(
        "relative overflow-hidden rounded-xl border border-line bg-panel px-4 pb-0 pt-3.5 shadow-[var(--shadow)]",
        onClick && "cursor-pointer transition-colors hover:border-primary/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 text-[12.5px] font-medium text-ink-2">
          <span
            className="grid h-7 w-7 place-items-center rounded-lg text-[13px]"
            style={{
              background: `color-mix(in srgb, ${kpi.color} 14%, transparent)`,
              color: kpi.color,
            }}
          >
            {LINE_ICONS[kpi.icon] ?? kpi.icon}
          </span>
          {kpi.label}
        </div>
        <span
          className={clsx(
            "rounded-full px-2 py-0.5 text-[11px] font-semibold tnum",
            kpi.changePct === null ? "bg-base text-ink-3" : isUp ? "bg-ok-bg text-ok" : "bg-bad-bg text-bad"
          )}
          title="Change vs the previous period of the same length"
        >
          {kpi.changePct === null ? "—" : `${isUp ? "▲" : "▼"} ${Math.abs(kpi.changePct).toFixed(1)}%`}
        </span>
      </div>

      <div className="mt-2 text-[30px] font-semibold leading-none tracking-tight tnum">
        {formatIndianNumber(kpi.value)}
      </div>

      <div className="mt-1 min-h-[16px] text-[11.5px] text-ink-3">{kpi.subText}</div>

      <div className="-mx-4 mt-1 h-14" role="img" aria-label={`${kpi.label} trend over the last seven weeks`}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={trendData} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
            <Area
              type="monotone"
              dataKey="value"
              stroke={kpi.color}
              fill={kpi.color}
              fillOpacity={0.14}
              strokeWidth={2}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
