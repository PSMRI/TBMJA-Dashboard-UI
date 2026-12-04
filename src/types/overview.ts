export type StatusBand = "green" | "amber" | "red" | "blue";

/** DB-06: every count split Active / Inactive. */
export interface ReachCount {
  label: string;
  total: number;
  active: number;
  inactive: number;
}

export interface Kpi {
  id: string;
  label: string;
  value: number;
  changePct: number;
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
  count: number;
  severity: "red" | "amber";
}

export interface FunnelStage {
  stage: string;
  count: number;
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
  value: number;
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
  cxr: number;
  presumptive: number;
}

export interface WeeklyCasesPoint {
  week: string;
  detected: number;
  treated: number;
}

export interface DonutSlice {
  label: string;
  value: number;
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
  actual: number;
  target: number;
  expectedToday: number;
}

export interface PerformanceRow {
  name: string;
  screened: number;
  presumptive: number;
  detected: number;
  treated: number;
  coverage: number;
}

export interface OverviewData {
  reach: ReachCount[];
  dataAsOf: string;
  staleTeams: number;
  kpis: Kpi[];
  actionTiles: ActionTile[];
  cascadeFunnel: FunnelStage[];
  benchmarks: Benchmark[];
  weekly: WeeklyPoint[];
  weeklyCases: WeeklyCasesPoint[];
  howTbWasFound: DonutSlice[];
  presumptiveRoute: DonutSlice[];
  detectedTotal: number;
  presumptiveTotal: number;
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
