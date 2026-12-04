"use client";

import {
  ComposedChart, Line, XAxis, YAxis, Tooltip, Legend, CartesianGrid, ResponsiveContainer,
} from "recharts";
import type { WeeklyPoint } from "@/types/overview";

/** Screened & CXR on the left axis, presumptive on the right — both labelled. */
export function WeeklyScreening({ data }: { data: WeeklyPoint[] }) {
  return (
    <div className="h-[330px] w-full" role="img" aria-label="Weekly screened, CXR done and presumptive TB">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid stroke="var(--line-soft)" vertical={false} />
          <XAxis dataKey="week" tick={{ fontSize: 11, fill: "var(--ink-3)" }} tickLine={false} />
          <YAxis
            yAxisId="left"
            tick={{ fontSize: 11, fill: "var(--ink-3)" }}
            tickLine={false}
            axisLine={false}
            width={52}
          />
          <YAxis
            yAxisId="right"
            orientation="right"
            tick={{ fontSize: 11, fill: "var(--ink-3)" }}
            tickLine={false}
            axisLine={false}
            width={48}
          />
          <Tooltip
            contentStyle={{
              fontSize: 12, borderRadius: 8, border: "1px solid var(--line)",
              boxShadow: "rgba(20, 40, 70, 0.12) 0px 4px 14px",
            }}
          />
          <Legend wrapperStyle={{ fontSize: 11 }} iconType="circle" />
          <Line yAxisId="left" type="monotone" dataKey="screened" name="Screened" stroke="var(--series-1)" strokeWidth={2} dot={{ r: 2.5 }} isAnimationActive={false} />
          <Line yAxisId="left" type="monotone" dataKey="cxr" name="CXR done" stroke="var(--series-3)" strokeWidth={2} dot={{ r: 2.5 }} isAnimationActive={false} />
          <Line yAxisId="right" type="monotone" dataKey="presumptive" name="Presumptive" stroke="var(--series-2)" strokeWidth={2} dot={{ r: 2.5 }} isAnimationActive={false} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
