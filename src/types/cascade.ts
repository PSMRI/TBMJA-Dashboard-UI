import type { StatusBand } from "./overview";

export interface CascadeBenchmarkRow {
  /** Cascade step label, e.g. "2 · Screening". Blank when it repeats the row above. */
  step: string;
  indicator: string;
  definition: string;
  benchmark: string;
  /** Pre-formatted, because some rows are counts and some are percentages. */
  result: string;
  numerator: string;
  denominator: string;
  status: StatusBand;
}

/** One demographic group's path through the cascade. */
export interface CascadeGroupRow {
  group: string;
  enumerated: number;
  enumeratedShare: number;
  screened: number;
  screenedShare: number;
  coverage: number;
  presumptive: number;
  presumptivePct: number;
  startedTreatment: number;
  /** This group's share of each stage, in percent — the chart above the table. */
  stageShares: { stage: string; share: number }[];
}

export interface CascadeSummaryRow {
  state: string;
  district: string;
  enumerated: number;
  screened: number;
  coverage: number;
  cxrDone: number;
  abnormalCxr: number;
  sputum: number;
  naatTested: number;
  detected: number;
  treated: number;
}

export interface MonthlyProgressRow {
  month: string;
  enumerated: number;
  screened: number;
  cxrDone: number;
  sputumCollected: number;
}

export interface CascadeData {
  benchmarkTable: CascadeBenchmarkRow[];
  bySex: CascadeGroupRow[];
  byAge: CascadeGroupRow[];
  summary: CascadeSummaryRow[];
  monthlyProgress: MonthlyProgressRow[];
}
