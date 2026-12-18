"use client";

import { useRouter } from "next/navigation";
import { clsx } from "clsx";
import { useProgrammeDashboard } from "./useProgrammeDashboard";
import { Panel, PanelHeader, PanelBody, PanelFooter } from "@/components/ui/Panel";
import { ChartInfo } from "@/components/ui/ChartInfo";
import { KpiCard } from "@/components/panels/KpiCard";
import { DataSourceBanner } from "@/components/panels/DataSourceBanner";
import { ActionTile } from "@/components/panels/ActionTile";
import { DataTable, type DataTableColumn } from "@/components/panels/DataTable";
import { CascadeFunnel } from "@/components/charts/CascadeFunnel";
import { BenchmarkGauge } from "@/components/charts/BenchmarkGauge";
import { Donut } from "@/components/charts/Donut";
import { WeeklyScreening } from "@/components/charts/WeeklyScreening";
import { CoverageBar } from "@/components/charts/CoverageBar";
import { BubbleChart } from "@/components/charts/BubbleChart";
import { PaceBar } from "@/components/charts/PaceBar";
import { formatIndianNumber, formatPercent } from "@/lib/utils/format";
import type { PerformanceRow } from "@/types/overview";
import { ProgrammeGeography } from "@/features/geography/ProgrammeGeography";
import { USE_API_DASHBOARD, USE_API_FILTERS } from "@/lib/programme/config";

export function OverviewPage() {
  const router = useRouter();
  const { data, status, live, partialError } = useProgrammeDashboard();

  if (status === "failed") {
    return <div className="flex h-64 items-center justify-center text-sm text-bad">Could not load overview data.</div>;
  }

  if (!data) {
    return <div className="flex h-64 items-center justify-center text-sm text-ink-3">Loading overview…</div>;
  }

  // Defensive: scope + filters should never combine to an empty set now that
  // the dropdowns cascade, but say so plainly rather than drawing blank panels.
  if (!USE_API_DASHBOARD && !USE_API_FILTERS && data.reach[1]?.total === 0) {
    return (
      <div className="rounded-xl border border-line bg-panel p-8 text-center shadow-[var(--shadow)]">
        <p className="text-[14px] font-semibold text-ink">No data for this combination</p>
        <p className="mt-1 text-[12.5px] text-ink-3">
          No camps have been recorded for the selected geography and period. Try widening the filters.
        </p>
      </div>
    );
  }

  const performanceColumns: DataTableColumn<PerformanceRow>[] = [
    { key: "name", header: data.performanceLevel, render: (r) => r.name },
    { key: "screened", header: "Screened", align: "right", render: (r) => formatIndianNumber(r.screened) },
    { key: "presumptive", header: "Presumptive", align: "right", render: (r) => formatIndianNumber(r.presumptive) },
    { key: "detected", header: "Detected", align: "right", render: (r) => formatIndianNumber(r.detected) },
    { key: "treated", header: "Treated", align: "right", render: (r) => formatIndianNumber(r.treated) },
    { key: "coverage", header: "Coverage", align: "right", render: (r) => formatPercent(r.coverage) },
  ];

  return (
    <div className="space-y-4" title={partialError ?? undefined}>
      <DataSourceBanner live={live} />

      <ProgrammeGeography sample={data} />

      {/* KPI cards */}
      <section className={clsx("grid gap-3 sm:grid-cols-2", data.kpis.length > 5 ? "xl:grid-cols-3 2xl:grid-cols-6" : "xl:grid-cols-5")}>
        {data.kpis.map((kpi) => (
          <KpiCard key={kpi.id} kpi={kpi} onClick={() => router.push(kpi.href)} />
        ))}
      </section>

      {/* Action tiles */}
      <section className="grid gap-3 md:grid-cols-4">
        {data.actionTiles.map((tile) => (
          <ActionTile key={tile.id} tile={tile} onClick={() => router.push("/needs-action")} />
        ))}
      </section>

      {/* Cascade (3 cols) + NTEP benchmarks (2 cols) */}
      <div className="grid items-start gap-4 xl:grid-cols-5">
        <div className="min-w-0 xl:col-span-3">
          <Panel>
            <PanelHeader
              title="TB care cascade"
              info={<ChartInfo source="outcomes" />}
              helper="Bar width is scaled so later steps stay visible · exact counts on each bar"
            />
            <PanelBody>
              <CascadeFunnel stages={data.cascadeFunnel} />
            </PanelBody>
            <PanelFooter sources={["TBMJA_Cascade_Long", "TBMJA_Cascade_KPI"]} />
          </Panel>
        </div>

        <div className="min-w-0 xl:col-span-2">
          <Panel>
            <PanelHeader
              title="NTEP benchmarks"
              action={<button className="font-medium text-primary hover:underline">All 11 →</button>}
            />
            <PanelBody>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {data.benchmarks.map((b) => (
                  <BenchmarkGauge key={b.id} benchmark={b} />
                ))}
              </div>
              <p className="mt-2 text-[11px] text-ink-3">
                Black tick = benchmark. Colour = status band from the live Indicator guide.
              </p>
            </PanelBody>
            <PanelFooter sources={["TBMJA_Cascade_KPI"]} />
          </Panel>
        </div>
      </div>

      {/* Weekly screening (3 cols) + donuts (2 cols) */}
      <div className="grid items-start gap-4 xl:grid-cols-5">
        <div className="min-w-0 xl:col-span-3">
          <Panel>
            <PanelHeader
              title="Weekly screening"
              info={<ChartInfo source="weekly" />}
              helper="Screened & CXR (left axis) · presumptive (right axis) · weeks starting Monday"
            />
            <PanelBody>
              <WeeklyScreening data={data.weekly} />
              <p className="text-[11px] text-ink-3">The latest week is still in progress.</p>
            </PanelBody>
            <PanelFooter sources={["TBMJA_Datasetv1"]} />
          </Panel>
        </div>

        <div className="min-w-0 space-y-4 xl:col-span-2">
          <Panel>
            <PanelHeader title="How TB was found" />
            <PanelBody>
              <Donut slices={data.howTbWasFound} centreValue={data.detectedTotal} centreLabel="TB detected" />
            </PanelBody>
            <PanelFooter sources={["TBMJA_Beneficiary_Profile"]} />
          </Panel>

          <Panel>
            <PanelHeader title="Route to presumptive TB" />
            <PanelBody>
              <Donut slices={data.presumptiveRoute} centreValue={data.presumptiveTotal} centreLabel="presumptive" />
            </PanelBody>
            <PanelFooter sources={["TBMJA_Cascade_Long"]} />
          </Panel>
        </div>
      </div>

      {/* District coverage + coverage vs yield */}
      <div className="grid items-start gap-4 xl:grid-cols-5">
        <div className="min-w-0 xl:col-span-3">
          <Panel>
            <PanelHeader
              title={`Screening coverage by ${data.breakdownLevelLower}`}
              helper="Click a bar to drill in"
              info={<ChartInfo source="breakdown" />}
            />
            <PanelBody>
              <CoverageBar
                ariaLabel={`Screening coverage by ${data.breakdownLevelLower}`}
                data={data.breakdown}
                benchmark={90}
                onBarClick={(name) => router.push(`/beneficiaries?area=${encodeURIComponent(name)}`)}
              />
            </PanelBody>
            <PanelFooter sources={["TBMJA_data"]} />
          </Panel>
        </div>

        <div className="min-w-0 xl:col-span-2">
          <Panel>
            <PanelHeader
              title={`${data.breakdownLevel}s: coverage vs TB yield`}
              helper="Bubble size = people screened"
              info={<ChartInfo source="breakdown" />}
            />
            <PanelBody>
              <BubbleChart data={data.breakdown} benchmarkCoverage={90} level={data.breakdownLevelLower} />
            </PanelBody>
            <PanelFooter sources={["TBMJA_data"]} />
          </Panel>
        </div>
      </div>

      {/* Pace bars */}
      <Panel>
        <PanelHeader title="Q4 2026 vs FCSDS target" helper="Day 56 of 92" />
        <PanelBody>
          <div className="flex flex-col gap-1">
            {data.paceVsTarget.map((p) => (
              <PaceBar key={p.id} datum={p} />
            ))}
          </div>
          <p className="mt-2 text-[11px] text-ink-3">
            % = share of where we should be today. Black tick = expected by today.
          </p>
        </PanelBody>
        <PanelFooter sources={["FCSDS_report", "FCSDS sheet (targets)"]} />
      </Panel>

      {/* State performance table */}
      <Panel>
        <PanelHeader
          title={`${data.performanceLevel}-wise performance`}
          helper="Click a row to drill down"
          info={<ChartInfo source="breakdown" />}
        />
        <DataTable
          columns={performanceColumns}
          rows={data.performance}
          pageSize={15}
          resetKey={data.performanceLevel}
          noun={`${data.performanceLevel.toLowerCase()}s`}
          rowKey={(r) => r.id ?? r.name}
          onRowClick={(r) => router.push(`/cascade?area=${encodeURIComponent(r.name)}`)}
        />
        <PanelFooter sources={["TBMJA_Datasetv1"]} />
      </Panel>
    </div>
  );
}
