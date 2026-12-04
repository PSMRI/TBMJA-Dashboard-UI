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
}

export type LiveStatus =
  | { state: "live"; fetchedAt: string }
  | { state: "demo"; reason: string; detail?: string };

export const OUTCOME_KEYS: (keyof OutcomesResponse)[] = [
  "screened", "cxr", "presumptive", "abnormalXray", "sputum", "truenat",
  "tbDetected", "asymptomaticTb", "conf", "tbDx", "treated",
  "newRelapseTreated", "rif", "drtb", "drtbTreated", "cxrEligible", "tnEligible",
];
