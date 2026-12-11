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
  /** Null when the result cannot be worked out (a count is missing), shown as "—". */
  status: StatusBand | null;
}

/** One demographic group's path through the cascade. */
export interface CascadeGroupRow {
  group: string;
  /** Null when the API has no registered population for the group. */
  enumerated: number | null;
  enumeratedShare: number | null;
  screened: number;
  screenedShare: number;
  coverage: number | null;
  presumptive: number;
  presumptivePct: number | null;
  startedTreatment: number;
  /** This group's share of each stage, in percent — the chart above the table. */
  stageShares: { stage: string; share: number }[];
}

export interface CascadeSummaryRow {
  state: string;
  district: string;
  enumerated: number;
  screened: number;
  /** Null when the API has no registered population for the area. */
  coverage: number | null;
  /** Null when the API does not send these columns. */
  cxrDone: number | null;
  abnormalCxr: number | null;
  sputum: number | null;
  naatTested: number | null;
  detected: number;
  treated: number;
}

export interface MonthlyProgressRow {
  month: string;
  /** Null where the API has no monthly figure; the chart leaves that series out. */
  enumerated: number | null;
  screened: number;
  cxrDone: number;
  sputumCollected: number | null;
}

export interface CascadeData {
  benchmarkTable: CascadeBenchmarkRow[];
  bySex: CascadeGroupRow[];
  byAge: CascadeGroupRow[];
  summary: CascadeSummaryRow[];
  monthlyProgress: MonthlyProgressRow[];
  /** The period the monthly panel covers, when it comes from the API. */
  monthlyPeriod?: string;
}
