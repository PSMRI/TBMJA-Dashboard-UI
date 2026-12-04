"use client";

import { BarChart, Bar, XAxis, YAxis, Cell, ReferenceLine, ResponsiveContainer, LabelList, Tooltip } from "recharts";
import type { SyncBarRow } from "@/types/teams";

export function SyncBars({ rows }: { rows: SyncBarRow[] }) {
  return (
    <div
      className="w-full"
      style={{ height: rows.length * 24 + 48 }}
      role="img"
      aria-label="Days since last sync by block team"
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} layout="vertical" margin={{ top: 18, right: 36, bottom: 4, left: 4 }}>
          <XAxis type="number" tick={{ fontSize: 10, fill: "var(--ink-3)" }} tickLine={false} />
          <YAxis
            type="category"
            dataKey="team"
            width={130}
            tick={{ fontSize: 10, fill: "var(--ink-2)" }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            cursor={{ fill: "var(--line-soft)" }}
            formatter={(v: unknown) => `${Number(v).toFixed(1)} days`}
            contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid var(--line)" }}
          />
          <ReferenceLine
            x={1}
            stroke="var(--ink)"
            strokeDasharray="4 3"
            label={{ value: "24 h", position: "top", fontSize: 10, fill: "var(--ink-3)" }}
          />
          <Bar dataKey="daysSinceSync" radius={[0, 3, 3, 0]} maxBarSize={14} isAnimationActive={false}>
            {rows.map((r) => (
              <Cell
                key={r.team}
                fill={r.daysSinceSync >= 2 ? "var(--bad)" : r.daysSinceSync >= 1 ? "var(--warn)" : "var(--ok)"}
              />
            ))}
            <LabelList
              dataKey="daysSinceSync"
              position="right"
              style={{ fontSize: 10, fill: "var(--ink-2)", fontWeight: 600 }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
