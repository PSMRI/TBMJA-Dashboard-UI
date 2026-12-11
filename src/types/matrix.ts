/** DB-19: one row of the screened-population matrix. */
export interface MatrixRow {
  /** Demographic category label, e.g. "Male" or ">5–15 years". */
  label: string;
  /** Which block the row belongs to — used for grouping and the overlap rule. */
  group: "sex" | "age" | "overlap" | "total";
  /** People who completed TB symptom screening (the API's `sym`). */
  screened: number;
  /** Share of the group's screening visits that included symptom screening; absent in sample data. */
  screenedPct?: number | null;
  cxrDone: number;
  truenatDone: number;
  /** DB-21: coverage as a percentage of the eligible group. */
  cxrPct: number | null;
  truenatPct: number | null;
  /** True for Pregnant women — shown separately, never added to the total. */
  excludedFromTotal?: boolean;
}

/** DB-23: unscreened population and the reasons recorded. */
export interface UnscreenedRow {
  label: string;
  count: number;
  pct: number;
}

export interface MatrixData {
  scopeLabel: string;
  rows: MatrixRow[];
  total: MatrixRow;
  unscreened: {
    total: number;
    groups: UnscreenedRow[];
    reasons: UnscreenedRow[];
    /** Why there are no reasons, as the API explains it. */
    note?: string | null;
  };
  /**
   * DB-20 reconciliation. If a check fails the UI shows a data-quality flag
   * instead of a number, rather than presenting a figure that does not add up.
   */
  checks: { label: string; passed: boolean; detail: string }[];
}
