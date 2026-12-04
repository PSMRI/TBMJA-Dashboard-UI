"use client";

import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LabelList } from "recharts";
import type { TeamBacklogRow } from "@/types/needsAction";

export function TeamBacklogBar({ rows }: { rows: TeamBacklogRow[] }) {
  return (
    <div
      className="w-full"
      style={{ height: Math.max(rows.length * 26 + 40, 160) }}
      role="img"
      aria-label="Diagnosed not on treatment by block team"
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 32, bottom: 4, left: 4 }}>
          <XAxis type="number" tick={{ fontSize: 10, fill: "var(--ink-3)" }} tickLine={false} />
          <YAxis
            type="category"
            dataKey="team"
            width={118}
            tick={{ fontSize: 10, fill: "var(--ink-2)" }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            cursor={{ fill: "var(--line-soft)" }}
            contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid var(--line)" }}
          />
          <Bar dataKey="count" fill="var(--bad)" radius={[0, 3, 3, 0]} maxBarSize={16} isAnimationActive={false}>
            <LabelList
              dataKey="count"
              position="right"
              style={{ fontSize: 10, fill: "var(--ink-2)", fontWeight: 600 }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
