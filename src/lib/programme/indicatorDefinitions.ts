import type { FcsdsIndicator, QuarterAchievement } from "@/types/fcsds";

type Definition = Pick<FcsdsIndicator, "id" | "guide" | "label" | "disagg" | "type" | "defect" | "note" | "unavailableReason">;

/** Existing indicator labels and workbook identifiers; no sample totals. */
export const FCSDS_SECTIONS: { title: string; indicators: Definition[] }[] = [
  { title: "Section 1 — Screening and testing", indicators: [
    {"id": "1.0", "guide": 1, "label": "Number of people screened for TB", "disagg": "M/F; ≤15, >15; Facility/Community", "type": "count"},
    {"id": "1.1", "guide": 2, "label": "Number of people screened with CXR", "disagg": "M/F; ≤15, >15; Facility/Community", "type": "count"},
    {"id": "1.2", "guide": 3, "label": "Number of people with presumptive TB", "disagg": "M/F; ≤15, >15; Facility/Community", "type": "count"},
    {"id": "1.3", "guide": 4, "label": "Presumptive TB identified on CXR abnormality without symptoms", "disagg": "M/F; ≤15, >15; Facility/Community", "type": "count"},
    {"id": "1.4", "guide": 5, "label": "Presumptive TB who received diagnostic testing", "disagg": "M/F; ≤15, >15", "type": "count"},
    {"id": "1.5", "guide": 6, "label": "Among those tested, number who received a rapid molecular test", "disagg": "M/F; ≤15, >15", "type": "count", "defect": "D2 — the source logic is identical to 1.4, so this can never differ from it", "note": "TrueNat — all testing in camps is molecular"},
  ] },
  { title: "Section 2 — Diagnosis", indicators: [
    {"id": "2.0", "guide": 7, "label": "Number of people detected with TB (all forms)", "disagg": "M/F; ≤15, >15", "type": "count", "defect": "D1 — the source logic counts only bacteriologically confirmed cases, which drops clinical and extrapulmonary TB and makes 2.0 equal 2.2. Shown here as all forms, per the guide definition"},
    {"id": "2.1", "guide": 8, "label": "TB diagnosed out of presumptive identified only on X-ray (asymptomatic TB)", "disagg": "M/F; ≤15, >15", "type": "count"},
    {"id": "2.2", "guide": 9, "label": "Number of bacteriologically confirmed pulmonary TB", "disagg": "M/F; ≤15, >15", "type": "count"},
  ] },
  { title: "Section 3 — Treatment initiation", indicators: [
    {"id": "3.0", "guide": 10, "label": "Bacteriologically confirmed TB started on treatment", "disagg": "M/F; ≤15, >15", "type": "count"},
    {"id": "3.1", "guide": 11, "label": "Bacteriologically negative (clinical TB) started on treatment", "disagg": "M/F; ≤15, >15", "type": "count", "defect": "D3 — no logic is defined for this indicator. Derived here as 3.3 minus 3.0, which is an assumption, not a measurement"},
    {"id": "3.2", "guide": 12, "label": "Extrapulmonary TB started on treatment", "disagg": "M/F; ≤15, >15", "type": "count", "defect": "D3 — no logic is defined. Shown as zero because camps do not diagnose extrapulmonary TB, not because the true value is zero", "note": "Not recorded by camp teams"},
    {"id": "3.3", "guide": 13, "label": "All forms of TB cases started treatment", "disagg": "M/F; ≤15, >15", "type": "count"},
    {"id": "3.4", "guide": 14, "label": "New and relapse pulmonary TB started on treatment", "disagg": "16 age-sex cells: M/F × 0–4, 5–14, 15–24, 25–34, 35–44, 45–54, 55–64, ≥65", "type": "count", "defect": "D8 — this indicator alone uses eight age bands; the split shown here is the standard one"},
  ] },
  { title: "Section 4 — Drug-resistant TB", indicators: [
    {"id": "4.0", "guide": 15, "label": "Bact. positive TB that received rifampicin resistance testing", "disagg": "M/F; ≤15, >15", "type": "count"},
    {"id": "4.1", "guide": 16, "label": "RR/MDR-TB diagnosed", "disagg": "M/F; ≤15, >15", "type": "count"},
    {"id": "5.0", "guide": 17, "label": "RR/MDR-TB started on treatment", "disagg": "M/F; ≤15, >15", "type": "count"},
  ] },
  { title: "Section 5 — Treatment outcomes", indicators: [
    {"id": "6.0", "guide": 18, "label": "DS-TB treatment success rate", "disagg": "M/F; ≤15, >15", "type": "rate", "unavailableReason": "Cohort outcome — due roughly 6 months after treatment start"},
    {"id": "7.0", "guide": 19, "label": "DR-TB treatment success rate", "disagg": "M/F; ≤15, >15", "type": "rate", "unavailableReason": "Cohort outcome — due after the DR-TB regimen ends"},
  ] },
  { title: "Section 6 — TPT screening, eligibility, initiation and completion", indicators: [
    {"id": "8.0", "guide": 20, "label": "People screened for TPT among contacts", "disagg": "M/F; ≤5, >5", "type": "count", "unavailableReason": "Contact investigation not captured by camp teams"},
    {"id": "8.1", "guide": 21, "label": "Active TB diagnosed among contacts screened for TPT", "disagg": "M/F; ≤5, >5", "type": "count", "unavailableReason": "Contact investigation not captured by camp teams"},
    {"id": "8.2", "guide": 22, "label": "People screened for TPT among PLHIV", "disagg": "M/F; ≤5, >5", "type": "count", "unavailableReason": "PLHIV status not captured by camp teams"},
    {"id": "8.3", "guide": 23, "label": "People screened for TPT among other risk groups", "disagg": "M/F; ≤5, >5", "type": "count", "unavailableReason": "Risk-group screening not captured by camp teams"},
    {"id": "8.4", "guide": 24, "label": "People eligible for TPT among contacts", "disagg": "M/F; ≤5, >5", "type": "count", "unavailableReason": "Contact investigation not captured by camp teams"},
    {"id": "8.5", "guide": 25, "label": "People eligible for TPT among PLHIV", "disagg": "M/F; ≤15, >15", "type": "count", "unavailableReason": "PLHIV status not captured by camp teams"},
    {"id": "8.6", "guide": 26, "label": "People eligible for TPT among other risk groups", "disagg": "M/F; ≤5, >5", "type": "count", "unavailableReason": "Risk-group screening not captured by camp teams"},
    {"id": "9.0", "guide": 27, "label": "People started on TPT (overall)", "disagg": "Not routinely disaggregated", "type": "count", "unavailableReason": "TPT initiation not in the live datasets"},
    {"id": "9.1", "guide": 28, "label": "People started TPT among contacts", "disagg": "M/F; ≤5, >5", "type": "count", "unavailableReason": "TPT initiation not in the live datasets"},
    {"id": "9.2", "guide": 29, "label": "People started TPT among PLHIV", "disagg": "M/F; ≤5, >5", "type": "count", "unavailableReason": "TPT initiation not in the live datasets"},
    {"id": "9.3", "guide": 30, "label": "People started TPT among other risk groups", "disagg": "M/F; ≤5, >5", "type": "count", "unavailableReason": "TPT initiation not in the live datasets"},
    {"id": "10.0", "guide": 31, "label": "TPT completion among contacts", "disagg": "M/F; ≤5, >5", "type": "rate", "unavailableReason": "Completion is due after the TPT course ends"},
    {"id": "10.1", "guide": 32, "label": "TPT completion among PLHIV", "disagg": "M/F; ≤5, >5", "type": "rate", "unavailableReason": "Completion is due after the TPT course ends"},
    {"id": "10.2", "guide": 33, "label": "TPT completion among other risk groups", "disagg": "M/F; ≤5, >5", "type": "rate", "unavailableReason": "Completion is due after the TPT course ends"},
  ] },
];

export const QUARTER_ROWS: Pick<QuarterAchievement, "id" | "label">[] = [
  {"id": "1.0", "label": "1.0 screened for TB"},
  {"id": "1.1", "label": "1.1 screened with CXR"},
  {"id": "1.2", "label": "1.2 with presumptive TB"},
  {"id": "1.3", "label": "1.3 Presumptive on CXR only"},
  {"id": "1.4", "label": "1.4 Presumptive TB tested"},
  {"id": "2.0", "label": "2.0 detected with TB"},
  {"id": "2.1", "label": "2.1 Asymptomatic TB diagnosed"},
  {"id": "2.2", "label": "2.2 Bact. confirmed pulmonary"},
  {"id": "3.3", "label": "3.3 All forms started treatment"},
  {"id": "3.4", "label": "3.4 New and relapse started"},
  {"id": "4.0", "label": "4.0 RIF resistance tested"},
  {"id": "4.1", "label": "4.1 RR/MDR-TB diagnosed"},
];
