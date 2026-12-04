"use client";

import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, CartesianGrid, ResponsiveContainer, LabelList } from "recharts";
import type { CascadeGroupRow } from "@/types/cascade";

const GROUP_COLORS = ["var(--series-1)", "var(--series-2)"];

/**
 * Each group's share of every cascade stage. Reading left to right, a group
 * whose bars shrink is dropping out of the cascade — which is the whole point
 * of the panel, and is invisible in the table of raw counts underneath.
 */
export function ShareByStage({ rows }: { rows: CascadeGroupRow[] }) {
  const stages = rows[0]?.stageShares.map((s) => s.stage) ?? [];

  // Recharts wants one row per stage with a column per group.
  const data = stages.map((stage, i) => {
    const point: Record<string, string | number> = { stage };
    rows.forEach((row) => {
      point[row.group] = Number(row.stageShares[i].share.toFixed(1));
    });
    return point;
  });

  // Headroom above the tallest bar so the value labels are not clipped.
  const max = Math.max(...rows.flatMap((r) => r.stageShares.map((s) => s.share)));
  const domainTop = max > 60 ? 100 : 60;

  return (
    <div className="h-[200px] w-full" role="img" aria-label="Share at each cascade stage">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 16, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid stroke="var(--line-soft)" vertical={false} />
          <XAxis dataKey="stage" tick={{ fontSize: 11, fill: "var(--ink-3)" }} tickLine={false} />
          <YAxis
            domain={[0, domainTop]}
            tick={{ fontSize: 11, fill: "var(--ink-3)" }}
            tickLine={false}
            axisLine={false}
            width={44}
            tickFormatter={(v: number) => `${v}%`}
          />
          <Tooltip
            cursor={{ fill: "var(--line-soft)" }}
            formatter={(v: unknown) => `${Number(v).toFixed(1)}%`}
            contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid var(--line)" }}
          />
          <Legend wrapperStyle={{ fontSize: 11 }} iconType="circle" />
          {rows.map((row, i) => (
            <Bar
              key={row.group}
              dataKey={row.group}
              fill={GROUP_COLORS[i % GROUP_COLORS.length]}
              radius={[3, 3, 0, 0]}
              maxBarSize={38}
              isAnimationActive={false}
            >
              <LabelList
                dataKey={row.group}
                position="top"
                formatter={(v: unknown) => `${Number(v).toFixed(1)}%`}
                style={{ fontSize: 10, fill: "var(--ink-2)" }}
              />
            </Bar>
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
