import type { IndicatorsData } from "@/lib/api/contracts/dashboard";
import type { FcsdsData } from "@/types/fcsds";
import { FCSDS_SECTIONS, QUARTER_ROWS } from "@/lib/programme/indicatorDefinitions";

/** API totals join by workbook code. Targets, monthly shares and splits are not invented. */
export function indicatorsModel(data: IndicatorsData): FcsdsData {
  const from = data.period.from;
  const to = data.period.to;
  const quarterToDate = from === "2026-10-01" && to !== null && to >= from && to <= "2026-12-31";
  const daysElapsed = to && to >= "2026-10-01" && to <= "2026-12-31"
    ? Math.floor((Date.parse(to) - Date.parse("2026-10-01")) / 86_400_000) + 1 : null;
  return {
    quarterAchievement: QUARTER_ROWS.map((row) => ({ ...row, pctOfTarget: null })),
    expectedTodayPct: daysElapsed === null ? null : daysElapsed / 92 * 100,
    daysElapsed, daysInQuarter: 92, monthlyVolumes: [], monthlyCases: [], indicatorsOnPace: null, indicatorsWithTarget: null,
    sections: FCSDS_SECTIONS.map((section) => ({
      title: section.title,
      indicators: section.indicators.map((definition) => {
        const indicator = data.indicators.find((row) => row.code === definition.id);
        return {
          ...definition,
          // These prototype warnings describe assumed calculations, which API mode never performs.
          defect: ["3.1", "3.2"].includes(definition.id) ? undefined : definition.defect,
          target: null, actual: quarterToDate ? indicator?.value ?? null : null, pacePct: null, sep: null, oct: null, nov: null,
          unavailableReason: !quarterToDate ? "Select 1 Oct–date in Q4 2026 for quarterly actuals."
            : indicator?.reason ?? (indicator?.available ? "Quarterly target not supplied by API" : definition.unavailableReason ?? "Not available from the API"),
        };
      }),
    })),
  };
}
