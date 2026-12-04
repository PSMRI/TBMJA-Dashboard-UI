"use client";

import { ComposedChart, Line, XAxis, YAxis, Tooltip, Legend, CartesianGrid, ResponsiveContainer } from "recharts";
import { formatIndianNumber } from "@/lib/utils/format";

export interface LineSeries {
  key: string;
  name: string;
  color: string;
  axis: "left" | "right";
}

/** Two y-axes, both labelled — used where one series is orders of magnitude smaller. */
export function DualAxisLines<Row extends { month: string }>({
  data,
  series,
  ariaLabel,
}: {
  data: Row[];
  series: LineSeries[];
  /** Announced to screen readers in place of the chart's SVG. */
  ariaLabel: string;
}) {
  return (
    <div className="h-[260px] w-full" role="img" aria-label={ariaLabel}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid stroke="var(--line-soft)" vertical={false} />
          <XAxis dataKey="month" tick={{ fontSize: 11, fill: "var(--ink-3)" }} tickLine={false} />
          <YAxis
            yAxisId="left"
            tick={{ fontSize: 11, fill: "var(--ink-3)" }}
            tickLine={false}
            axisLine={false}
            width={62}
            tickFormatter={(v: number) => formatIndianNumber(v)}
          />
          <YAxis
            yAxisId="right"
            orientation="right"
            tick={{ fontSize: 11, fill: "var(--ink-3)" }}
            tickLine={false}
            axisLine={false}
            width={56}
            tickFormatter={(v: number) => formatIndianNumber(v)}
          />
          <Tooltip
            formatter={(v: unknown) => formatIndianNumber(Number(v))}
            contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid var(--line)" }}
          />
          <Legend wrapperStyle={{ fontSize: 11 }} iconType="circle" />
          {series.map((s) => (
            <Line
              key={s.key}
              yAxisId={s.axis}
              type="monotone"
              dataKey={s.key}
              name={s.name}
              stroke={s.color}
              strokeWidth={2}
              dot={{ r: 3 }}
              isAnimationActive={false}
            />
          ))}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
