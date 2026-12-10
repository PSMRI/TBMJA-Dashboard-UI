import type { GeographyLevel } from "./filters";

export type StatusBand = "green" | "amber" | "red" | "blue";

/** DB-06: every count split Active / Inactive. */
export interface ReachCount {
  level: GeographyLevel;
  label: string;
  total: number | null;
  active: number | null;
  inactive: number | null;
}

export interface Kpi {
  id: string;
  label: string;
  value: number | null;
  changePct: number | null;
  subText: string;
  icon: string;
  color: string;
  trend: number[];
  /** DB-08: where clicking this card drills to. */
  href: string;
}

export interface ActionTile {
  id: string;
  label: string;
  subLabel: string;
  count: number | null;
  severity: "red" | "amber";
}

export interface FunnelStage {
  stage: string;
  count: number | null;
  /** Scaled bar width so later stages stay visible. */
  widthPct: number;
  rateLabel?: string;
  /** Render the rate in neutral ink rather than the bar's colour. */
  rateMuted?: boolean;
  lossLabel?: string;
  tone?: "blue" | "warn" | "ok";
}

export interface Benchmark {
  id: string;
  label: string;
  value: number | null;
  benchmark: number;
  unit: string;
  status: StatusBand;
  aimLabel: string;
  /** Gauge scale top; defaults to 100. NAAT positivity uses 10. */
  scaleMax?: number;
}

export interface WeeklyPoint {
  week: string;
  screened: number;
  cxr: number | null;
  presumptive: number | null;
}

export interface WeeklyCasesPoint {
  week: string;
  detected: number;
  treated: number;
}

export interface DonutSlice {
  label: string;
  value: number | null;
  color: string;
}

/** One row of the geography breakdown: district, or TB unit when drilled in. */
export interface GeoBreakdownRow {
  name: string;
  coverage: number;
  yieldPerLakh: number;
  screened: number;
}

export interface PaceVsTarget {
  /** FC-SDS indicator id, e.g. "1.0". */
  id: string;
  indicator: string;
  actual: number | null;
  target: number | null;
  expectedToday: number | null;
}

export interface PerformanceRow {
  /** Stable area id from the API, when there is one. */
  id?: string;
  name: string;
  screened: number;
  presumptive: number;
  detected: number;
  treated: number;
  /** Null when the area has no registered population to measure against. */
  coverage: number | null;
}

export interface OverviewData {
  reach: ReachCount[];
  dataAsOf: string;
  staleTeams: number | null;
  kpis: Kpi[];
  actionTiles: ActionTile[];
  cascadeFunnel: FunnelStage[];
  benchmarks: Benchmark[];
  weekly: WeeklyPoint[];
  weeklyCases: WeeklyCasesPoint[];
  howTbWasFound: DonutSlice[];
  presumptiveRoute: DonutSlice[];
  detectedTotal: number | null;
  presumptiveTotal: number | null;
  /** "District" normally; "TB unit" once a single district is in view. */
  breakdownLevel: string;
  /** Same, cased for mid-sentence use: "district" but "TB unit". */
  breakdownLevelLower: string;
  breakdown: GeoBreakdownRow[];
  paceVsTarget: PaceVsTarget[];
  /** "State" normally, narrowing to "District"/"TB unit" as filters tighten. */
  performanceLevel: string;
  performance: PerformanceRow[];
}
