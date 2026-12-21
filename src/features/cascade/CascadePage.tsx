"use client";

import { clsx } from "clsx";
import { Paginated } from "@/components/ui/Paginated";
import { useProgrammeCascade } from "./useProgrammeCascade";
import { Panel, PanelHeader, PanelBody, PanelFooter } from "@/components/ui/Panel";
import { ChartInfo } from "@/components/ui/ChartInfo";
import { StatusPill } from "@/components/panels/StatusPill";
import { GroupCascadeTable } from "./GroupCascadeTable";
import { MonthlyProgress } from "@/components/charts/MonthlyProgress";
import { formatIndianNumber, formatPercent } from "@/lib/utils/format";
import { useChartExplanation } from "@/lib/hooks/useChartExplanation";

/** Coverage colours: green >=90%, amber 70-90%, red <70%. */
function coverageClass(coverage: number | null) {
  if (coverage === null) return "text-ink-3";
  if (coverage >= 90) return "bg-ok-bg text-ok";
  if (coverage >= 70) return "bg-warn-bg text-[#9a6210]";
  return "bg-bad-bg text-bad";
}

/** Shown where the API has no data yet, so an empty panel is not mistaken for a fault. */
function NotAvailable() {
  return <p className="py-10 text-center text-[12.5px] text-ink-3">Not available from the API yet.</p>;
}

export function CascadePage() {
  const { data, status, partialError } = useProgrammeCascade();
  // The API names the source of each panel's numbers; a panel it names none for shows no source.
  const outcomesSource = useChartExplanation("outcomes")?.source;
  const indicatorsSource = useChartExplanation("indicators")?.source;
  const breakdownSource = useChartExplanation("breakdown")?.source;

  if (status === "failed") {
    return <div className="flex h-64 items-center justify-center text-sm text-bad">Could not load cascade data.</div>;
  }
  if (!data) {
    return <div className="flex h-64 items-center justify-center text-sm text-ink-3">Loading cascade…</div>;
  }

  // A state is named on its first district; that is worked out on the whole list, before it is cut into pages.
  const districts = data.summary.map((row, i) => ({ row, firstOfState: i === 0 || data.summary[i - 1].state !== row.state }));

  return (
    <div className="space-y-4" title={partialError ?? undefined}>
      <Panel>
        <PanelHeader
          title="Cascade performance against NTEP benchmarks"
          helper="Same indicators, definitions and bands as the live Indicator guide"
          info={<ChartInfo source="outcomes" />}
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
                    <td className="px-4 py-2">{row.status ? <StatusPill status={row.status} /> : <span className="text-ink-3">—</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </PanelBody>
        <PanelFooter sources={outcomesSource ? [outcomesSource] : []} />
      </Panel>

      <div className="grid gap-4 xl:grid-cols-2">
        <Panel>
          <PanelHeader
            title="Cascade by sex"
            helper="A group whose share shrinks along the cascade is being lost"
            info={<ChartInfo source="indicators" />}
          />
          <PanelBody>
            {data.bySex.length ? <GroupCascadeTable rows={data.bySex} /> : <NotAvailable />}
          </PanelBody>
          <PanelFooter sources={indicatorsSource ? [indicatorsSource] : []} />
        </Panel>

        <Panel>
          <PanelHeader
            title="Cascade by age group"
            helper="A group whose share shrinks along the cascade is being lost"
            info={<ChartInfo source="indicators" />}
          />
          <PanelBody>
            {data.byAge.length ? <GroupCascadeTable rows={data.byAge} /> : <NotAvailable />}
          </PanelBody>
          <PanelFooter sources={indicatorsSource ? [indicatorsSource] : []} />
        </Panel>
      </div>

      <Panel>
        <PanelHeader
          title="State & district-wise cascade summary"
          helper="Coverage colours: green ≥90% · amber 70–90% · red <70%"
          info={<ChartInfo source="breakdown" />}
        />
        <PanelBody className="p-0">
          <Paginated items={districts} pageSize={15} resetKey="district-summary" noun="districts">
            {(shown) => (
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
                {shown.map(({ row, firstOfState }, i) => {
                  // Name the state on its first district, as the prototype does, and again at the top of a page.
                  const showState = firstOfState || i === 0;
                  return (
                    <tr key={row.district} className="border-b border-line-soft last:border-0">
                      <td className="px-4 py-2 font-medium text-ink-2">{showState ? row.state : ""}</td>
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
            )}
          </Paginated>
        </PanelBody>
        <PanelFooter sources={breakdownSource ? [breakdownSource] : []} />
      </Panel>

      <Panel>
        <PanelHeader
          title="Monthly progress through the cascade"
          helper={data.monthlyPeriod ?? "Sep – Nov 2026, all dates"}
          info={<ChartInfo source="indicators" />}
        />
        <PanelBody>
          {data.monthlyProgress.length ? (
            <>
              <MonthlyProgress data={data.monthlyProgress} />
              {data.monthlyProgress.some((row) => row.sputumCollected !== null) && (
                <p className="text-[11px] text-ink-3">
                  Sputum collected is about 1% of screened, so its bars are small. Exact values show on hover.
                </p>
              )}
            </>
          ) : <NotAvailable />}
        </PanelBody>
        <PanelFooter sources={indicatorsSource ? [indicatorsSource] : []} />
      </Panel>
    </div>
  );
}
