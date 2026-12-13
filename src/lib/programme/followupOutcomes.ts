/** The follow-up lists that open on the Beneficiaries page (`?outcome=<key>`), named as the Needs action page names them. */
export const FOLLOWUP_OUTCOME_LABELS: Record<string, string> = {
  noTx: "TB detected, treatment not started",
  noDrtbTx: "RR/MDR-TB not started on DR-TB treatment",
  noNaat: "Sputum collected, NAAT result not recorded",
  noSputum: "Presumptive TB, sputum not collected",
  noCxr: "Presumptive TB, chest X-ray not done",
};
