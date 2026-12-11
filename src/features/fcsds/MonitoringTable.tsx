"use client";

import { Fragment, useState } from "react";
import { clsx } from "clsx";
import { formatIndianNumber } from "@/lib/utils/format";
import type { FcsdsSection } from "@/types/fcsds";

function paceClass(pace: number) {
  if (pace >= 95) return "bg-ok-bg text-ok";
  if (pace >= 80) return "bg-warn-bg text-[#9a6210]";
  return "bg-bad-bg text-bad";
}

const num = (v: number | null) => (v === null ? "—" : formatIndianNumber(v));

export function MonitoringTable({ sections, monthLabels, quarterName, actualLabel }: { sections: FcsdsSection[]; monthLabels: string[]; quarterName: string; actualLabel?: string }) {
  const [open, setOpen] = useState<Record<string, boolean>>({ "1.0": true });

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[1040px] text-[12.5px]">
        <thead>
          <tr className="border-b border-line text-left text-[11px] text-ink-3">
            <th className="px-3 py-2 font-medium">id no</th>
            <th className="px-3 py-2 font-medium">guide</th>
            <th className="px-3 py-2 font-medium">Performance indicator</th>
            <th className="px-3 py-2 text-right font-medium">{quarterName} target</th>
            <th className="px-3 py-2 text-right font-medium">{actualLabel ?? `${quarterName} actual`}</th>
            <th className="px-3 py-2 font-medium">Progress vs pace</th>
            {monthLabels.map((month) => <th key={month} className="px-3 py-2 text-right font-medium">{month}</th>)}
          </tr>
        </thead>
        <tbody>
          {sections.map((section) => (
            <Fragment key={section.title}>
              <tr className="bg-base">
                <td colSpan={6 + monthLabels.length} className="px-3 py-1.5 text-[11px] font-semibold text-ink-2">
                  {section.title}
                </td>
              </tr>

              {section.indicators.map((ind) => (
                <Fragment key={ind.id}>
                  <tr className={clsx(!(ind.splits && open[ind.id]) && "border-b border-line-soft")}>
                    <td className="px-3 py-2 font-mono text-[11px] text-ink-3">{ind.id}</td>
                    <td className="px-3 py-2 text-center font-mono text-[11px] text-ink-3">{ind.guide}</td>
                    <td className="px-3 py-2">
                      <div className="font-medium">
                        {ind.label}
                        {ind.type === "rate" && (
                          <span className="ml-1.5 rounded bg-base px-1 text-[9.5px] font-medium text-ink-3">rate</span>
                        )}
                      </div>
                      <div className="text-[10.5px] text-ink-3">{ind.disagg}</div>
                      {ind.note && <div className="text-[11px] text-ink-3">{ind.note}</div>}
                      {/* A known defect in the source definition, surfaced not hidden. */}
                      {ind.defect && (
                        <div className="mt-1 rounded border border-warn/30 bg-warn-bg px-1.5 py-0.5 text-[10.5px] text-[#9a6210]">
                          {ind.defect}
                        </div>
                      )}
                      {ind.splits && (
                        <button
                          onClick={() => setOpen((o) => ({ ...o, [ind.id]: !o[ind.id] }))}
                          aria-expanded={Boolean(open[ind.id])}
                          className="mt-0.5 text-[11px] font-medium text-primary hover:underline"
                        >
                          {open[ind.id] ? "▾ hide split" : "▸ M/F · age"}
                        </button>
                      )}
                    </td>
                    <td className="px-3 py-2 text-right tnum">{num(ind.target)}</td>
                    <td className="px-3 py-2 text-right font-semibold tnum">{num(ind.actual)}</td>
                    <td className="px-3 py-2">
                      {ind.pacePct !== null ? (
                        <span className={clsx("inline-block rounded-md px-1.5 py-0.5 text-[11px] font-semibold tnum", paceClass(ind.pacePct))}>
                          {ind.pacePct.toFixed(0)}%
                        </span>
                      ) : (
                        <span className="text-[11px] text-ink-3">
                          {ind.unavailableReason ?? "No quarterly target in sheet"}
                        </span>
                      )}
                    </td>
                    {monthLabels.map((month, i) => <td key={month} className="px-3 py-2 text-right tnum text-ink-2">{num(ind.months[i] ?? null)}</td>)}
                  </tr>

                  {ind.splits && open[ind.id] &&
                    ind.splits.map((split, i, all) => {
                      const last = i === all.length - 1;
                      return (
                        <tr key={split.id} className={clsx("border-t border-line-soft bg-base/40", last && "border-b")}>
                          <td className="px-3 py-2" />
                          <td className="px-3 py-2" />
                          <td className={clsx(
                            // Tree connector: a vertical line from the parent, curving into an arrow at each split.
                            // Every measurement derives from the two variables, so the line and arrow stay aligned.
                            "relative py-2 pr-3 text-ink [--tree-arm:0.875rem] [--tree-x:1rem]",
                            "pl-[calc(var(--tree-x)_+_var(--tree-arm)_+_1.125rem)]",
                            "before:absolute before:left-[var(--tree-x)] before:top-0 before:w-px before:bg-line before:content-['']",
                            last ? "before:h-1/2 after:rounded-bl-md after:border-l" : "before:h-full",
                            "after:absolute after:left-[var(--tree-x)] after:top-1/2 after:h-2 after:w-[var(--tree-arm)] after:-translate-y-full after:border-b after:border-line after:content-['']",
                          )}>
                            <span aria-hidden className="absolute left-[calc(var(--tree-x)_+_var(--tree-arm))] top-1/2 -translate-y-1/2 text-[8px] text-ink-3">▶</span>
                            <span className="sr-only">Split of {ind.id}: </span>
                            <span className="flex items-center gap-2.5">
                              <span className="rounded-md border border-line bg-panel px-1.5 py-0.5 font-mono text-[11px] text-ink-3">{split.id}</span>
                              {split.label}
                            </span>
                          </td>
                          <td className="px-3 py-2" />
                          <td className="px-3 py-2 text-right font-semibold tnum">{formatIndianNumber(split.actual)}</td>
                          <td className="px-3 py-2" />
                          {monthLabels.map((month, i) => <td key={month} className="px-3 py-2 text-right tnum text-ink-2">{formatIndianNumber(split.months[i] ?? null)}</td>)}
                        </tr>
                      );
                    })}
                </Fragment>
              ))}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
}
