"use client";

import { BarChart, Bar, XAxis, YAxis, Cell, ReferenceLine, ResponsiveContainer, LabelList, Tooltip } from "recharts";
import type { QuarterAchievement as Row } from "@/types/fcsds";

/** Green once past the expected-today line, amber within 15 points, else red. */
function colorFor(pct: number | null, expected: number | null) {
  if (pct === null || expected === null) return "var(--line-soft)";
  if (pct >= expected * 0.95) return "var(--ok)";
  if (pct >= expected * 0.8) return "var(--warn)";
  return "var(--bad)";
}

export function QuarterAchievementChart({
  rows,
  expectedTodayPct,
}: {
  rows: Row[];
  expectedTodayPct: number | null;
}) {
  return (
    <div
      className="w-full"
      style={{ height: rows.length * 28 + 56 }}
      role="img"
      aria-label="Q4 achievement against FCSDS targets"
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} layout="vertical" margin={{ top: 20, right: 44, bottom: 4, left: 4 }}>
          <XAxis
            type="number"
            domain={[0, 100]}
            tick={{ fontSize: 10, fill: "var(--ink-3)" }}
            tickFormatter={(v: number) => `${v}%`}
          />
          <YAxis
            type="category"
            dataKey="label"
            width={190}
            tick={{ fontSize: 10, fill: "var(--ink-2)" }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            cursor={{ fill: "var(--line-soft)" }}
            formatter={(v: unknown) => `${Number(v).toFixed(0)}% of target`}
            contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid var(--line)" }}
          />
          <ReferenceLine
            x={expectedTodayPct ?? undefined}
            stroke="var(--ink)"
            strokeDasharray="4 3"
            label={{
              value: `Expected today ${expectedTodayPct === null ? "—" : Math.round(expectedTodayPct)}%`,
              position: "top",
              fontSize: 10,
              fill: "var(--ink-3)",
            }}
          />
          <Bar dataKey="pctOfTarget" radius={[0, 3, 3, 0]} maxBarSize={16} isAnimationActive={false}>
            {rows.map((r) => (
              <Cell key={r.id} fill={colorFor(r.pctOfTarget, expectedTodayPct)} />
            ))}
            <LabelList
              dataKey="pctOfTarget"
              position="right"
              formatter={(v: unknown) => `${Number(v).toFixed(0)}%`}
              style={{ fontSize: 10, fill: "var(--ink-2)", fontWeight: 600 }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
