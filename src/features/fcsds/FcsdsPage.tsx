"use client";

import { useProgrammeIndicators } from "./useProgrammeIndicators";
import { formatIndianNumber } from "@/lib/utils/format";
import { Panel, PanelHeader, PanelBody, PanelFooter } from "@/components/ui/Panel";
import { ChartInfo } from "@/components/ui/ChartInfo";
import { useChartExplanation } from "@/lib/hooks/useChartExplanation";
import { QuarterAchievementChart } from "@/components/charts/QuarterAchievement";
import { DualAxisLines } from "@/components/charts/DualAxisLines";
import { MonitoringTable } from "./MonitoringTable";

export function FcsdsPage() {
  const { data, status, context } = useProgrammeIndicators();
  // Live data names its own source; the typed names stay as the demo-mode fallback.
  const apiSource = useChartExplanation("indicators", undefined, context)?.source;
  const sources = (typed: string[]) => (apiSource ? [apiSource] : typed);

  if (status === "failed") {
    return <div className="flex h-64 items-center justify-center text-sm text-bad">Could not load the FC-SDS report.</div>;
  }
  if (!data) {
    return <div className="flex h-64 items-center justify-center text-sm text-ink-3">Loading FC-SDS report…</div>;
  }

  return (
    <div className="space-y-4">
      <Panel>
        <PanelHeader
          title={`FCSDS monitoring tool · ${data.quarterLabel}`}
          info={<ChartInfo source="indicators" context={context} />}
          helper={`Day ${formatIndianNumber(data.daysElapsed)} of ${data.daysInQuarter}`}
          action={
            <button className="ml-3 font-medium text-primary hover:underline">
              Download in sheet layout (CSV)
            </button>
          }
        />
        <PanelBody className="p-0">
          <MonitoringTable sections={data.sections} monthLabels={data.monthLabels} quarterName={data.quarterName} actualLabel={data.actualLabel} />
        </PanelBody>
        <PanelFooter sources={sources(["FCSDS_report", "5 FCSDS Monitoring 2026.xlsx (targets)"])} />
      </Panel>

      <p className="text-[11px] text-ink-3">
        {data.footnote ?? (<>
          * November to date (25 Nov). Pace = actual ÷ (quarter target × days elapsed ÷ {data.daysInQuarter}).
          Q4 runs Oct–Dec, so the quarter actual is Oct + Nov; September is shown for context only.
          Indicators the programme cannot report yet show the reason instead of a zero.
        </>)}
      </p>
      <Panel>
        <PanelHeader
          title={`${data.quarterName} achievement against FCSDS targets`}
          helper={`${formatIndianNumber(data.indicatorsOnPace)} of ${formatIndianNumber(data.indicatorsWithTarget)} indicators on pace · day ${formatIndianNumber(data.daysElapsed)} of ${data.daysInQuarter}`}
        />
        <PanelBody>
          <QuarterAchievementChart
            rows={data.quarterAchievement}
            expectedTodayPct={data.expectedTodayPct}
          />
          <p className="mt-2 text-[11px] text-ink-3">
            Bar = actual as % of the full-quarter target. Dashed line = where an even pace would be
            today. Green ≥95% of pace · amber 80–95% · red below 80%.
          </p>
        </PanelBody>
        <PanelFooter sources={sources(["FCSDS_report", "5 FCSDS Monitoring 2026.xlsx (targets)"])} />
      </Panel>

      <div className="grid gap-4 xl:grid-cols-2">
        <Panel>
          <PanelHeader title="Monthly volumes · screening" helper="Presumptive on the right axis" />
          <PanelBody>
            <DualAxisLines
              ariaLabel="Monthly screened, CXR and presumptive"
              data={data.monthlyVolumes}
              series={[
                { key: "screened", name: "1.0 Screened", color: "var(--series-1)", axis: "left" },
                { key: "cxr", name: "1.1 CXR", color: "var(--series-3)", axis: "left" },
                { key: "presumptive", name: "1.2 Presumptive", color: "var(--series-2)", axis: "right" },
              ]}
            />
          </PanelBody>
          <PanelFooter sources={sources(["TBMJA_Datasetv1"])} />
        </Panel>

        <Panel>
          <PanelHeader title="Monthly cases · diagnosis & treatment" helper="DR-TB on the right axis" />
          <PanelBody>
            <DualAxisLines
              ariaLabel="Monthly TB detected, treated and DR-TB"
              data={data.monthlyCases}
              series={[
                { key: "detected", name: "2.0 Detected", color: "var(--series-1)", axis: "left" },
                { key: "treated", name: "3.3 Started treatment", color: "var(--ok)", axis: "left" },
                { key: "drTb", name: "4.1 RR/MDR-TB", color: "var(--bad)", axis: "right" },
              ]}
            />
          </PanelBody>
          <PanelFooter sources={sources(["TBMJA_Datasetv1"])} />
        </Panel>
      </div>

    </div>
  );
}
