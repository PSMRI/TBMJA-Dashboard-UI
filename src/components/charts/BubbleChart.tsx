"use client";

import { ScatterChart, Scatter, XAxis, YAxis, ZAxis, ReferenceLine, ResponsiveContainer, Tooltip } from "recharts";
import type { GeoBreakdownRow } from "@/types/overview";

export function BubbleChart({
  data,
  benchmarkCoverage,
  level,
}: {
  data: GeoBreakdownRow[];
  benchmarkCoverage: number;
  level: string;
}) {
  // Fit the axes to the data in view. With a fixed 0-600 scale a drilled-in
  // district's units all collapse into one corner of the chart.
  const coverages = data.length ? data.map((d) => d.coverage) : [0];
  const yields = data.length ? data.map((d) => d.yieldPerLakh) : [0];
  const pad = (lo: number, hi: number, min: number) => {
    const span = Math.max(hi - lo, min);
    const mid = (lo + hi) / 2;
    return [Math.max(mid - span, 0), mid + span] as const;
  };
  const [xLo, xHi] = pad(Math.min(...coverages), Math.max(...coverages), 6);
  const [yLo, yHi] = pad(Math.min(...yields), Math.max(...yields), 40);

  return (
    <div className="w-full">
      <div className="h-[260px] w-full" role="img" aria-label="Coverage against TB yield, one bubble per area">
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: 8, right: 16, bottom: 16, left: 0 }}>
            <XAxis
              type="number"
              dataKey="coverage"
              name="Coverage"
              unit="%"
              domain={[Math.floor(xLo), Math.ceil(Math.min(xHi, 100))]}
              tick={{ fontSize: 11, fill: "var(--ink-3)" }}
              label={{ value: "Coverage %", position: "insideBottom", offset: -8, fontSize: 11, fill: "var(--ink-3)" }}
            />
            <YAxis
              type="number"
              dataKey="yieldPerLakh"
              name="Yield per lakh"
              domain={[Math.floor(yLo), Math.ceil(yHi)]}
              tick={{ fontSize: 11, fill: "var(--ink-3)" }}
              label={{ value: "Yield / lakh", angle: -90, position: "insideLeft", fontSize: 11, fill: "var(--ink-3)" }}
            />
            <ZAxis type="number" dataKey="screened" range={[80, 400]} />
            <ReferenceLine x={benchmarkCoverage} stroke="var(--ink)" strokeDasharray="4 3" />
            <Tooltip
              cursor={{ strokeDasharray: "3 3" }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const d = payload[0].payload as GeoBreakdownRow;
                return (
                  <div className="rounded-md border border-line bg-panel px-3 py-2 text-[11px] shadow-sm">
                    <p className="font-semibold text-ink">{d.name}</p>
                    <p className="text-ink-2">Coverage: {d.coverage.toFixed(1)}%</p>
                    <p className="text-ink-2">Yield/lakh: {d.yieldPerLakh}</p>
                  </div>
                );
              }}
            />
            <Scatter data={data} fill="var(--series-1)" fillOpacity={0.7} isAnimationActive={false} />
          </ScatterChart>
        </ResponsiveContainer>
      </div>
      <p className="text-[11px] text-ink-3">
        Each bubble is one {level}. Bottom-left = low coverage and low yield: check
        enumeration quality first.
      </p>
    </div>
  );
}
