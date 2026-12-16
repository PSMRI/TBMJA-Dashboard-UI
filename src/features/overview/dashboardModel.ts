import type { CampsData } from "@/lib/api/contracts/camps";
import type { AnalysisData, BreakdownData, IndicatorsData, UnscreenedData, WeeklyData, WeeklyPointData } from "@/lib/api/contracts/dashboard";
import type { Filters } from "@/types/filters";
import { ALL_BLOCKS, ALL_DISTRICTS, ALL_PHIS, ALL_STATES } from "@/types/filters";
import type { OutcomesResponse } from "@/types/live";
import type { OverviewData, StatusBand } from "@/types/overview";
import { formatIndianNumber, formatPercent } from "@/lib/utils/format";
import * as view from "@/lib/programme/overviewPresentation";

const ratio = (n: number | undefined, d: number | undefined) => n !== undefined && d !== undefined && d > 0 ? n / d * 100 : null;
const band = (n: number | null, aim: number): StatusBand => n === null ? "blue" : n >= aim ? "green" : n >= aim * 0.85 ? "amber" : "red";

/** One weekly series, or nothing: a line with weeks missing would draw a trend the data does not support. */
function weeklySeries(weeks: WeeklyPointData[], pick: (week: WeeklyPointData) => number | null): number[] {
  const values = weeks.map(pick);
  return values.length > 0 && values.every((value): value is number => value !== null) ? values : [];
}

/** Translate documented measures into the original Overview; absent measures stay null. */
export function dashboardModel(
  outcomes: OutcomesResponse,
  filters: Filters,
  sources: { weekly?: WeeklyData; indicators?: IndicatorsData; unscreened?: UnscreenedData; analysis?: AnalysisData; breakdown?: BreakdownData; camps?: CampsData } = {},
): OverviewData {
  const o = outcomes;
  const { camps, weekly, unscreened, indicators, analysis, breakdown } = sources;
  const areas = breakdown?.rows ?? [];
  // Analysis cover is explicitly screened + pending. Registration totals are a different measure.
  const cover = analysis?.pies.find((pie) => pie.id === "cover");
  const analysisEnumerated = cover?.slices.reduce((sum, slice) => sum + slice.count, 0);
  const enumerated = unscreened?.enumerated ?? analysisEnumerated;
  const coverage = ratio(o.screened, enumerated);
  const cxr = ratio(o.cxr, o.cxrEligible);
  const truenat = ratio(o.truenat, o.tnEligible);
  const initiation = ratio(o.treated, o.tbDetected);
  const nns = o.tbDetected > 0 ? Math.round(o.screened / o.tbDetected) : null;
  const completeCamps = camps && camps.camps.length === camps.summary.total;
  const campCounts: Record<string, number | null> = {
    "not-conducted": completeCamps ? camps.camps.filter((camp) => camp.status === "NOT_CONDUCTED").length : null,
    ongoing: camps?.summary.ongoing ?? null, conducted: camps?.summary.conducted ?? null, "mop-up": camps?.summary.mopUp ?? null,
  };
  const weeks = weekly?.weekly ?? [];
  // Households have no weekly series, so the line runs from the previous period (worked out from the API's own change) to this one.
  const households = o.households !== null && o.change.households !== null && o.change.households > -100
    ? [Math.round(o.households / (1 + o.change.households / 100)), o.households] : [];
  const trends: Record<string, number[]> = {
    screened: weeks.map((point) => point.screened),
    cxr: weeklySeries(weeks, (point) => point.cxr), presumptive: weeklySeries(weeks, (point) => point.presumptive),
    detected: weeklySeries(weeks, (point) => point.tbDetected), treatment: weeklySeries(weeks, (point) => point.treated),
    households,
  };
  // Drug-sensitive and resistant TB together make up the confirmed cases. Clinically diagnosed cases are not recorded,
  // so that slice is left out rather than drawn as zero; the ring waits for both parts it can show.
  const found = o.tbFound;
  const ring = view.howTbWasFound;
  const foundRing = found.drugSensitive !== null && found.rifampicinResistant !== null
    ? [
        { ...ring[0], label: "Drug-sensitive TB", value: found.drugSensitive },
        { ...ring[1], value: found.rifampicinResistant },
        ...(found.clinicallyDiagnosed !== null ? [{ ...ring[2], value: found.clinicallyDiagnosed }] : []),
      ]
    : ring.map((row) => ({ ...row, value: null }));
  const values: Record<string, number | null> = { screened: o.screened, cxr: o.cxr, presumptive: o.presumptive, detected: o.tbDetected, treatment: o.treated, households: o.households };
  const changes: Record<string, number | null> = {
    screened: o.change.screened, cxr: o.change.cxr, presumptive: o.change.presumptive, detected: o.change.tbDetected, treatment: o.change.treated, households: o.change.households,
  };
  const subText: Record<string, string> = {
    screened: `${formatPercent(coverage)} of ${formatIndianNumber(enumerated)} enumerated`,
    cxr: `${formatPercent(cxr)} of eligible`,
    presumptive: `${formatIndianNumber(o.sputumCollected)} sputum collected`,
    detected: `NNS ${formatIndianNumber(nns)} · ${formatPercent(ratio(o.conf, o.truenat))} positivity`,
    treatment: `${formatPercent(initiation)} of diagnosed`,
    households: "Unique households registered",
  };
  const benchmarkValues: Record<string, number | null> = {
    coverage, cxr, truenat, positivity: ratio(o.conf, o.truenat), initiation, camps: null,
  };
  const level = filters.state === ALL_STATES ? "State" : filters.district === ALL_DISTRICTS ? "District"
    : filters.block === ALL_BLOCKS ? "TB unit" : filters.phi === ALL_PHIS ? "PHI" : "Village";
  const width = (count: number | null) => count === null || !enumerated ? 0 : Math.max(count / enumerated * 100, 18);
  return {
    reach: view.reach.map((row) => ({ ...row, total: null, active: null, inactive: null })),
    dataAsOf: camps?.sync.lastSyncAt?.replace("T", " ") ?? "—", staleTeams: camps?.sync.staleTeams ?? null,
    kpis: view.kpis.map((row) => ({
      ...row, value: values[row.id], changePct: changes[row.id], subText: subText[row.id],
      trend: trends[row.id] ?? [],
    })),
    actionTiles: view.actionTiles.map((row) => ({ ...row, count: campCounts[row.id] })),
    cascadeFunnel: [
      { stage: "Enumerated", count: enumerated ?? null, widthPct: enumerated ? 100 : 0, tone: "blue" },
      { stage: "Screened for TB", count: o.screened, widthPct: width(o.screened), rateLabel: `${formatPercent(coverage)} coverage`, tone: "warn" },
      { stage: "Chest X-ray done", count: o.cxr, widthPct: width(o.cxr), rateLabel: `${formatPercent(cxr)} of eligible`, tone: "ok" },
      { stage: "Presumptive TB", count: o.presumptive, widthPct: width(o.presumptive), rateLabel: `${formatPercent(ratio(o.presumptive, o.screened))} of screened`, tone: "ok" },
      // `sputum` is diagnostic testing; collection is its own `sputumCollected` count. A rate above 100% of
      // presumptive means the two measures cover different people, so only the count is shown then.
      { stage: "Sputum collected", count: o.sputumCollected, widthPct: width(o.sputumCollected), tone: "blue",
        ...(o.sputumCollected !== null && o.sputumCollected <= o.presumptive
          ? { rateLabel: `${formatPercent(ratio(o.sputumCollected, o.presumptive))} of presumptive` } : {}) },
      { stage: "Truenat tested", count: o.truenat, widthPct: width(o.truenat), rateLabel: `${formatPercent(truenat)} completion`, tone: "ok" },
      { stage: "TB diagnosed", count: o.tbDetected, widthPct: width(o.tbDetected), tone: "warn" },
      { stage: "Started treatment", count: o.treated, widthPct: width(o.treated), rateLabel: `${formatPercent(initiation)} initiated`,
        lossLabel: `−${formatIndianNumber(Math.max(o.tbDetected - o.treated, 0))} not on treatment`, tone: "warn" },
    ],
    benchmarks: view.benchmarks.map((row) => ({
      ...row, value: benchmarkValues[row.id], status: row.id === "positivity" ? "blue" : band(benchmarkValues[row.id], row.benchmark),
    })),
    weekly: weeks.map((point) => ({ week: point.date, screened: point.screened, cxr: point.cxr, presumptive: point.presumptive })),
    weeklyCases: weeks.flatMap((point) => point.tbDetected !== null && point.treated !== null
      ? [{ week: point.date, detected: point.tbDetected, treated: point.treated }] : []),
    detectedTotal: o.tbDetected, presumptiveTotal: o.presumptive,
    howTbWasFound: foundRing,
    presumptiveRoute: view.presumptiveRoute.map((row, index) => ({ ...row, value: index === 0 ? Math.max(o.presumptive - o.abnormalXray, 0) : o.abnormalXray })),
    breakdownLevel: level, breakdownLevelLower: level === "PHI" || level === "TB unit" ? level : level.toLowerCase(),
    // Charts need both measures; an area without a denominator is left out of them, never plotted as 0.
    breakdown: areas.flatMap((area) => area.coverage === null || area.yieldPerLakh === null ? []
      : [{ name: area.name, coverage: area.coverage, yieldPerLakh: area.yieldPerLakh, screened: area.screened }]),
    performanceLevel: level,
    performance: areas.map(({ id, name, screened, presumptive, detected, treated, coverage }) => ({ id, name, screened, presumptive, detected, treated, coverage })),
    paceVsTarget: view.paceVsTarget.map((row) => ({
      ...row, actual: indicators?.indicators.find((indicator) => indicator.code === row.id)?.value ?? null,
      target: null, expectedToday: null,
    })),
  };
}
