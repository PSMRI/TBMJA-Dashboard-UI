import type { MatrixRow } from "@/types/matrix";

export interface Indicator {
  code: string;
  name: string;
  value: number | null;
  available: boolean;
  reason: string | null;
}
export interface IndicatorsData {
  indicators: Indicator[];
  people: number;
  reportingAsOf: string | null;
  period: { from: string | null; to: string | null };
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
export interface WeeklyData { weekly: { date: string; screened: number }[] }
export interface AnalysisData {
  pies: { id: string; title: string; sub: string | null; slices: { label: string; count: number; tone: string | null }[] }[];
}
