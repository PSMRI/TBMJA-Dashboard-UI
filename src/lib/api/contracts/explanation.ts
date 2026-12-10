/** Plain-text "how is this calculated" help sent by the API for a chart. All fields are optional except the summary and metric label. */
export interface MetricExplanation {
  id: string;
  label: string;
  meaning: string | null;
  recordsCounted: string | null;
  formula: string | null;
  numerator: string | null;
  denominator: string | null;
  dateRule: string | null;
  filterRules: string | null;
  eligibility: string | null;
  rounding: string | null;
  missingValues: string | null;
  zeroDenominator: string | null;
}

export interface ChartExplanation {
  summary: string;
  formula: string | null;
  /** Dataset name shown as the footer chip. */
  source: string | null;
  metrics: MetricExplanation[];
}

/** Any chart response may carry an explanation next to its data. */
export interface WithExplanation { explanation?: ChartExplanation }
