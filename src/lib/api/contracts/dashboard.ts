import type { MatrixRow } from "@/types/matrix";

export interface Indicator {
  code: string;
  name: string;
  value: number | null;
  available: boolean;
  reason: string | null;
  /** Sex / age / setting split, when the API sends one. Codes are `<indicator>.<n>` (.1 male, .2 female, .3 up to 15 years, .4 over 15). */
  breakdown?: { code: string; group: string; value: number; monthly?: Record<string, number>; enumerated?: number }[];
  /** People by month of first screening, keyed `YYYY-MM`. */
  monthly?: Record<string, number>;
  /** Set when the value covers only part of what its name says; `note` says which part. */
  partial?: boolean;
  note?: string;
}
export interface IndicatorsData {
  indicators: Indicator[];
  people: number;
  reportingAsOf: string | null;
  period: { from: string | null; to: string | null };
  /** The calendar quarter holding the period end (or today), with the days gone and in total. */
  quarter?: { from: string; to: string; daysElapsed: number; daysInQuarter: number };
  /** People registered in the area, by sex, age band and registration month. Optional until the API sends it. */
  enumerated?: IndicatorEnumerated;
  /** Sputum collected per month, keyed `YYYY-MM`. */
  sputumCollectedMonthly?: Record<string, number>;
}
/** Registered people: sex keys M, F, T (transgender), U (not recorded); age keys Y (15 or younger), O (over 15), U. */
export interface IndicatorEnumerated {
  total: number | null;
  bySex: Record<string, number>;
  byAge: Record<string, number>;
  monthly: Record<string, number>;
}
export interface ScreenedMatrixData {
  rows: (MatrixRow & { id: string; cxrEligible: number; tnEligible: number })[];
  total: MatrixRow;
}
export interface UnscreenedData {
  enumerated: number; reached: number; total: number;
  male: number; female: number; trans: number; unknown: number; noId: number;
  pregnant: number; children15: number;
  reasons: { label: string; count: number }[];
  note: string | null;
}
export interface RegistrationsData {
  total: number; screened: number; pending: number; days: number;
  latest: string | null; districts: number; teams: number;
  /** The report only shows an empty array; row layout is deliberately not assumed. */
  rows: Record<string, unknown>[];
}
export interface HouseholdsData {
  total: number; days: number; latest: string | null; villages: number; teams: number;
  rows: Record<string, unknown>[];
}
export interface CoverageData { registrations: RegistrationsData; households: HouseholdsData }
/** One area one level below the selected area (state under All states, district under a state, ...). */
export interface BreakdownRow {
  id: string; name: string;
  screened: number; enumerated: number; presumptive: number; detected: number; treated: number;
  /** Null when the API has no denominator for the area. */
  coverage: number | null; yieldPerLakh: number | null;
  /** Optional extras: null when the API does not send them. */
  cxr: number | null; abnormalCxr: number | null; sputum: number | null; truenat: number | null;
  /** True when coverage is below the mop-up threshold; null when nobody is enumerated or the API does not say. */
  mopUpRequired: boolean | null;
  /** The state a district belongs to, so districts can be grouped. */
  parentId: string; parentName: string | null;
}
/** The same measures summed over every row, for a totals line. */
export interface BreakdownTotals { areas: number | null; enumerated: number; screened: number; coverage: number | null }
export interface BreakdownData { level: string; rows: BreakdownRow[]; totals: BreakdownTotals | null; mopUpThreshold: number | null }
/** One Monday-starting week. Everything except `screened` is optional until the API sends it. */
export interface WeeklyPointData {
  date: string; screened: number;
  cxr: number | null; presumptive: number | null; tbDetected: number | null; treated: number | null;
}
export interface WeeklyData { weekly: WeeklyPointData[] }
export interface AnalysisData {
  pies: { id: string; title: string; sub: string | null; slices: { label: string; count: number; tone: string | null }[] }[];
}

/** One person on a follow-up list. The API does not send person rows yet, so `rows` is usually null. */
export interface FollowupPerson {
  id: string;
  /** Masked by the server. */
  name: string;
  age: number | null;
  sex: "M" | "F" | null;
  village: string;
  team: string;
  /** ISO date the wait started. */
  since: string;
  waitingDays: number;
  /** The queue's own last column: basis of diagnosis, Ni-kshay ID, specimen ID or treatment phase. */
  detail: string;
}
/** Open items per queue, by area (district or team). A queue the API leaves out is null. */
export type FollowupCounts = Record<"noSputum" | "noCxr" | "noNaat" | "noDrtbTx" | "noTx", number | null>;
export interface FollowupDistrict { id: string; name: string; counts: FollowupCounts; total: number | null }
export interface FollowupTeam { id: string; name: string; counts: FollowupCounts; total: number | null }
export interface FollowupAgeing { label: string; count: number }
export interface FollowupList {
  key: string;
  label: string;
  count: number;
  rule: string | null;
  /** The beneficiary-list outcome that opens these people. */
  listOutcome: string | null;
  /** Optional extras; null until the API sends them. */
  over14Days: number | null;
  /** People by days waiting, in the API's own bucket order and names (for example 0-7, 8-14, 15-30, 31+). */
  ageing: FollowupAgeing[] | null;
  rows: FollowupPerson[] | null;
}
export interface FollowupData {
  lists: FollowupList[];
  /** Null when the API does not split the lists (it does not when a camp status is chosen). */
  byDistrict: FollowupDistrict[] | null;
  teamBacklog: FollowupTeam[] | null;
  reportingAsOf: string | null;
}
