/** A sub-row under an indicator: sex, age band or setting. */
export interface FcsdsSplit {
  id: string;
  label: string;
  actual: number;
  /** One value per month column; null where the month has no figure. */
  months: (number | null)[];
}

export interface FcsdsIndicator {
  /** Workbook (Layer B) id, e.g. "1.0" — what the sheet and dashboard key on. */
  id: string;
  /** Guide (Layer A) number, 1 to 33. */
  guide: number;
  label: string;
  /** Mandatory disaggregation set for this indicator. */
  disagg: string;
  type: "count" | "rate";
  /** A known defect in the source definition, surfaced rather than hidden. */
  defect?: string;
  /** Shown under the label, e.g. "TrueNat — same as 1.4 in camps". */
  note?: string;
  /** Null when the FC-SDS sheet carries no quarterly target for this row. */
  target: number | null;
  actual: number | null;
  /** actual ÷ (target × days elapsed ÷ days in quarter), as a percentage. */
  pacePct: number | null;
  /** One value per `FcsdsData.monthLabels` entry. */
  months: (number | null)[];
  /** Why this indicator has no number yet — shown instead of a false zero. */
  unavailableReason?: string;
  splits?: FcsdsSplit[];
}

export interface FcsdsSection {
  title: string;
  indicators: FcsdsIndicator[];
}

export interface QuarterAchievement {
  id: string;
  label: string;
  /** Actual as a percentage of the full-quarter target. */
  pctOfTarget: number | null;
}

export interface MonthlyVolumePoint {
  month: string;
  screened: number | null;
  cxr: number | null;
  presumptive: number | null;
}

export interface MonthlyCasePoint {
  month: string;
  detected: number | null;
  treated: number | null;
  drTb: number | null;
}

export interface FcsdsData {
  /** "Q4 2026 (Oct – Dec)" and "Q4". */
  quarterLabel: string;
  quarterName: string;
  /** Heading of the actual column when the figures cover less than the quarter so far, e.g. "Actual (12 Nov – 11 Dec)". */
  actualLabel?: string;
  /** Column headings for `months`, e.g. Oct, Nov, Dec*. */
  monthLabels: string[];
  /** Replaces the default footnote when the API supplies the period. */
  footnote?: string;
  quarterAchievement: QuarterAchievement[];
  /** Where an even pace would be today, as a percentage of the quarter. */
  expectedTodayPct: number | null;
  daysElapsed: number | null;
  daysInQuarter: number;
  monthlyVolumes: MonthlyVolumePoint[];
  monthlyCases: MonthlyCasePoint[];
  sections: FcsdsSection[];
  indicatorsOnPace: number | null;
  indicatorsWithTarget: number | null;
}
