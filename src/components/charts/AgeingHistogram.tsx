"use client";

import { BarChart, Bar, XAxis, Cell, ResponsiveContainer, LabelList, Tooltip } from "recharts";
import type { AgeingBucket } from "@/types/needsAction";

// Grey while it is still fresh, amber in the middle, red once it is old.
const BUCKET_COLOR = [
  "var(--wait)",
  "var(--wait)",
  "var(--warn)",
  "var(--warn)",
  "var(--bad)",
];

/** The palette runs fresh to old across however many bands there are (five in the original design). */
const bucketColor = (index: number, total: number) =>
  BUCKET_COLOR[total < 2 ? 0 : Math.round(index * (BUCKET_COLOR.length - 1) / (total - 1))];

export function AgeingHistogram({ buckets }: { buckets: AgeingBucket[] }) {
  return (
    <div className="h-[92px] w-full" role="img" aria-label="How long people have been waiting">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={buckets} margin={{ top: 14, right: 4, bottom: 0, left: 4 }}>
          <XAxis
            dataKey="label"
            tick={{ fontSize: 10, fill: "var(--ink-3)" }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            cursor={{ fill: "var(--line-soft)" }}
            contentStyle={{ fontSize: 11, borderRadius: 8, border: "1px solid var(--line)" }}
          />
          <Bar dataKey="count" radius={[3, 3, 0, 0]} maxBarSize={46} isAnimationActive={false}>
            {buckets.map((b, i) => (
              <Cell key={b.label} fill={bucketColor(i, buckets.length) ?? "var(--wait)"} />
            ))}
            <LabelList
              dataKey="count"
              position="top"
              style={{ fontSize: 10, fill: "var(--ink-2)", fontWeight: 600 }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
