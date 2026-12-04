"use client";

import { useEffect } from "react";
import { clsx } from "clsx";
import { useAppDispatch, useAppSelector } from "@/lib/hooks/redux";
import { loadCascade } from "@/store/slices/cascadeSlice";
import { Panel, PanelHeader, PanelBody, PanelFooter } from "@/components/ui/Panel";
import { StatusPill } from "@/components/panels/StatusPill";
import { GroupCascadeTable } from "./GroupCascadeTable";
import { MonthlyProgress } from "@/components/charts/MonthlyProgress";
import { formatIndianNumber, formatPercent } from "@/lib/utils/format";

/** Coverage colours: green >=90%, amber 70-90%, red <70%. */
function coverageClass(coverage: number) {
  if (coverage >= 90) return "bg-ok-bg text-ok";
  if (coverage >= 70) return "bg-warn-bg text-[#9a6210]";
  return "bg-bad-bg text-bad";
}

export function CascadePage() {
  const dispatch = useAppDispatch();
  const { data, status } = useAppSelector((s) => s.cascade);
  const filters = useAppSelector((s) => s.filters);
  const session = useAppSelector((s) => s.auth.session);

  useEffect(() => {
    if (!session) return;
    dispatch(loadCascade({ filters, scope: session.scope }));
  }, [dispatch, filters, session]);

  if (status === "failed") {
    return <div className="flex h-64 items-center justify-center text-sm text-bad">Could not load cascade data.</div>;
  }
  if (!data) {
    return <div className="flex h-64 items-center justify-center text-sm text-ink-3">Loading cascade…</div>;
  }

  return (
    <div className="space-y-4">
      <Panel>
        <PanelHeader
          title="Cascade performance against NTEP benchmarks"
          helper="Same indicators, definitions and bands as the live Indicator guide"
        />
        <PanelBody className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-[12.5px]">
              <thead>
                <tr className="border-b border-line text-left text-[11px] text-ink-3">
                  <th className="px-4 py-2 font-medium">Step</th>
                  <th className="px-4 py-2 font-medium">Indicator</th>
                  <th className="px-4 py-2 font-medium">Definition</th>
                  <th className="px-4 py-2 font-medium">Benchmark</th>
                  <th className="px-4 py-2 text-right font-medium">Result</th>
                  <th className="px-4 py-2 text-right font-medium">Numerator</th>
                  <th className="px-4 py-2 text-right font-medium">Denominator</th>
                  <th className="px-4 py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {data.benchmarkTable.map((row) => (
                  <tr key={row.indicator} className="border-b border-line-soft last:border-0">
                    <td className="px-4 py-2 font-medium text-ink-2 whitespace-nowrap">{row.step}</td>
                    <td className="px-4 py-2 font-medium">{row.indicator}</td>
                    <td className="px-4 py-2 text-ink-3">{row.definition}</td>
                    <td className="px-4 py-2 text-ink-3 whitespace-nowrap">{row.benchmark}</td>
                    <td className="px-4 py-2 text-right font-semibold tnum">{row.result}</td>
                    <td className="px-4 py-2 text-right tnum text-ink-2">{row.numerator}</td>
                    <td className="px-4 py-2 text-right tnum text-ink-2">{row.denominator}</td>
                    <td className="px-4 py-2"><StatusPill status={row.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </PanelBody>
        <PanelFooter sources={["TBMJA_Cascade_KPI"]} />
      </Panel>

      <div className="grid gap-4 xl:grid-cols-2">
        <Panel>
          <PanelHeader
            title="Cascade by sex"
            helper="A group whose share shrinks along the cascade is being lost"
          />
          <PanelBody>
            <GroupCascadeTable rows={data.bySex} />
          </PanelBody>
          <PanelFooter sources={["TBMJA_Cascade_Long"]} />
        </Panel>

        <Panel>
          <PanelHeader
            title="Cascade by age group"
            helper="A group whose share shrinks along the cascade is being lost"
          />
          <PanelBody>
            <GroupCascadeTable rows={data.byAge} />
          </PanelBody>
          <PanelFooter sources={["TBMJA_Cascade_Long"]} />
        </Panel>
      </div>

      <Panel>
        <PanelHeader
          title="State & district-wise cascade summary"
          helper="Coverage colours: green ≥90% · amber 70–90% · red <70%"
        />
        <PanelBody className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-[12.5px]">
              <thead>
                <tr className="border-b border-line text-left text-[11px] text-ink-3">
                  <th className="px-4 py-2 font-medium">State</th>
                  <th className="px-4 py-2 font-medium">District</th>
                  <th className="px-4 py-2 text-right font-medium">Enumerated</th>
                  <th className="px-4 py-2 text-right font-medium">Screened</th>
                  <th className="px-4 py-2 text-right font-medium">Coverage</th>
                  <th className="px-4 py-2 text-right font-medium">CXR done</th>
                  <th className="px-4 py-2 text-right font-medium">Abnormal CXR</th>
                  <th className="px-4 py-2 text-right font-medium">Sputum</th>
                  <th className="px-4 py-2 text-right font-medium">NAAT tested</th>
                  <th className="px-4 py-2 text-right font-medium">TB detected</th>
                  <th className="px-4 py-2 text-right font-medium">Treatment initiated</th>
                </tr>
              </thead>
              <tbody>
                {data.summary.map((row, i) => {
                  // Only name the state on its first district, as the prototype does.
                  const firstOfState = i === 0 || data.summary[i - 1].state !== row.state;
                  return (
                    <tr key={row.district} className="border-b border-line-soft last:border-0">
                      <td className="px-4 py-2 font-medium text-ink-2">{firstOfState ? row.state : ""}</td>
                      <td className="px-4 py-2 font-medium text-primary">{row.district}</td>
                      <td className="px-4 py-2 text-right tnum">{formatIndianNumber(row.enumerated)}</td>
                      <td className="px-4 py-2 text-right tnum">{formatIndianNumber(row.screened)}</td>
                      <td className="px-4 py-2 text-right">
                        <span className={clsx("inline-block rounded-md px-1.5 py-0.5 tnum", coverageClass(row.coverage))}>
                          {formatPercent(row.coverage)}
                        </span>
                      </td>
                      <td className="px-4 py-2 text-right tnum">{formatIndianNumber(row.cxrDone)}</td>
                      <td className="px-4 py-2 text-right tnum">{formatIndianNumber(row.abnormalCxr)}</td>
                      <td className="px-4 py-2 text-right tnum">{formatIndianNumber(row.sputum)}</td>
                      <td className="px-4 py-2 text-right tnum">{formatIndianNumber(row.naatTested)}</td>
                      <td className="px-4 py-2 text-right font-semibold tnum">{formatIndianNumber(row.detected)}</td>
                      <td className="px-4 py-2 text-right tnum">{formatIndianNumber(row.treated)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </PanelBody>
        <PanelFooter sources={["TBMJA_Cascade"]} />
      </Panel>

      <Panel>
        <PanelHeader title="Monthly progress through the cascade" helper="Sep – Nov 2026, all dates" />
        <PanelBody>
          <MonthlyProgress data={data.monthlyProgress} />
          <p className="text-[11px] text-ink-3">
            Sputum collected is about 1% of screened, so its bars are small. Exact values show on hover.
          </p>
        </PanelBody>
        <PanelFooter sources={["TBMJA_Cascade"]} />
      </Panel>
    </div>
  );
}
