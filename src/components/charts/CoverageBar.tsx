"use client";

import { BarChart, Bar, XAxis, YAxis, ReferenceLine, ResponsiveContainer, Cell, LabelList } from "recharts";
import type { GeoBreakdownRow } from "@/types/overview";

export function CoverageBar({
  data,
  benchmark,
  onBarClick,
  ariaLabel = "Screening coverage by area",
}: {
  data: GeoBreakdownRow[];
  benchmark: number;
  onBarClick?: (name: string) => void;
  /** Announced to screen readers in place of the chart's SVG. */
  ariaLabel?: string;
}) {
  // Keep the row height steady whether there are 3 bars or 9, so a drilled-in
  // view does not render a handful of enormous bars.
  const height = Math.max(data.length * 30 + 56, 170);

  return (
    <div className="w-full" style={{ height }} role="img" aria-label={ariaLabel}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ left: 8, right: 16, top: 16, bottom: 4 }}>
          <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11, fill: "var(--ink-3)" }} />
          <YAxis
            type="category"
            dataKey="name"
            width={120}
            tick={{ fontSize: 11, fill: "var(--ink-2)" }}
          />
          <ReferenceLine
            x={benchmark}
            stroke="var(--ink)"
            strokeDasharray="4 3"
            label={{ value: `${benchmark}% aim`, position: "top", fontSize: 10, fill: "var(--ink-3)" }}
          />
          <Bar
            dataKey="coverage"
            radius={[0, 4, 4, 0]}
            maxBarSize={22}
            onClick={(entry) => onBarClick?.((entry as unknown as GeoBreakdownRow).name)}
            cursor={onBarClick ? "pointer" : undefined}
            isAnimationActive={false}
          >
            {data.map((d) => (
              <Cell key={d.name} fill={d.coverage >= benchmark ? "var(--ok)" : "var(--series-1)"} />
            ))}
            {/* Inside the bar: an outside label collides with the dashed
                benchmark line, since most bars end close to it. */}
            <LabelList
              dataKey="coverage"
              position="insideRight"
              formatter={(v: unknown) => `${Number(v).toFixed(1)}%`}
              style={{ fontSize: 11, fill: "#fff", fontWeight: 600 }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
