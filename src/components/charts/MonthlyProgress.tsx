"use client";

import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, CartesianGrid, ResponsiveContainer } from "recharts";
import { formatIndianNumber } from "@/lib/utils/format";
import type { MonthlyProgressRow } from "@/types/cascade";

const SERIES = [
  { key: "enumerated", name: "Enumerated", color: "var(--chart-blue)" },
  { key: "screened", name: "Screened", color: "var(--series-1)" },
  { key: "cxrDone", name: "CXR done", color: "var(--series-3)" },
  { key: "sputumCollected", name: "Sputum collected", color: "var(--series-4)" },
] as const;

export function MonthlyProgress({ data }: { data: MonthlyProgressRow[] }) {
  return (
    <div className="h-[300px] w-full" role="img" aria-label="Monthly enumerated, screened, CXR done and sputum collected">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
          <CartesianGrid stroke="var(--line-soft)" vertical={false} />
          <XAxis dataKey="month" tick={{ fontSize: 11, fill: "var(--ink-3)" }} tickLine={false} />
          <YAxis
            tick={{ fontSize: 11, fill: "var(--ink-3)" }}
            tickLine={false}
            axisLine={false}
            width={56}
            tickFormatter={(v: number) => formatIndianNumber(v)}
          />
          <Tooltip
            cursor={{ fill: "var(--line-soft)" }}
            formatter={(v: unknown) => formatIndianNumber(Number(v))}
            contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid var(--line)" }}
          />
          <Legend wrapperStyle={{ fontSize: 11 }} iconType="circle" />
          {SERIES.filter((s) => data.some((row) => row[s.key] != null)).map((s) => (
            <Bar key={s.key} dataKey={s.key} name={s.name} fill={s.color} radius={[3, 3, 0, 0]} isAnimationActive={false} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
