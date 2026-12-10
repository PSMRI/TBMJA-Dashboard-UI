/** A sub-row under an indicator: sex, age band or setting. */
export interface FcsdsSplit {
  id: string;
  label: string;
  actual: number;
  sep: number;
  oct: number;
  nov: number;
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
  sep: number | null;
  oct: number | null;
  nov: number | null;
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
  screened: number;
  cxr: number;
  presumptive: number;
}

export interface MonthlyCasePoint {
  month: string;
  detected: number;
  treated: number;
  drTb: number;
}

export interface FcsdsData {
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
