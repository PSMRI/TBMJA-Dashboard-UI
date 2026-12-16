/** Exactly the shape /api/dashboard/outcomes returns. */
export interface OutcomesResponse {
  screened: number;
  cxr: number;
  presumptive: number;
  abnormalXray: number;
  sputum: number;
  truenat: number;
  tbDetected: number;
  asymptomaticTb: number;
  conf: number;
  tbDx: number;
  treated: number;
  newRelapseTreated: number;
  rif: number;
  drtb: number;
  drtbTreated: number;
  /** Denominators — coverage is measured against these, not against screened. */
  cxrEligible: number;
  tnEligible: number;
  /** Sample collection, distinct from `sputum` (tests done). Null when the API does not send it. */
  sputumCollected: number | null;
  /** People reporting symptoms, distinct from presumptive (which includes X-ray only). Null when not sent. */
  symptomatic: number | null;
  /** People with an abnormal chest X-ray, distinct from `abnormalXray` (X-ray only). Null when not sent. */
  abnormalCxr: number | null;
  /** Unique households registered (counted by registration date). Null when the API does not send it. */
  households: number | null;
  /** Percentage change against the previous period; null where the API sends none. */
  change: Record<OutcomeChangeKey, number | null>;
  /** TB detected, by how it was found; null where the API has no rule for it yet. */
  tbFound: Record<TbFoundKey, number | null>;
}

export const OUTCOME_CHANGE_KEYS = ["screened", "cxr", "presumptive", "tbDetected", "treated", "households"] as const;
export type OutcomeChangeKey = (typeof OUTCOME_CHANGE_KEYS)[number];
export const TB_FOUND_KEYS = ["bacteriologicallyConfirmed", "rifampicinResistant", "drugSensitive", "clinicallyDiagnosed"] as const;
export type TbFoundKey = (typeof TB_FOUND_KEYS)[number];

export type LiveStatus =
  | { state: "live"; fetchedAt: string }
  | { state: "demo"; reason: string; detail?: string };

/** Required whole-number counts; the extras above are optional and handled leniently. */
export const OUTCOME_KEYS: (keyof OutcomesResponse)[] = [
  "screened", "cxr", "presumptive", "abnormalXray", "sputum", "truenat",
  "tbDetected", "asymptomaticTb", "conf", "tbDx", "treated",
  "newRelapseTreated", "rif", "drtb", "drtbTreated", "cxrEligible", "tnEligible",
];
