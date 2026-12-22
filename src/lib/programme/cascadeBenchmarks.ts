import type { CascadeBenchmarkRow } from "@/types/cascade";
import type { StatusBand } from "@/types/overview";
import { formatIndianNumber, formatPercent } from "@/lib/utils/format";

/** The counts every benchmark row is worked out from. Null means "not available". */
export interface CascadeCounts {
  enumerated: number | null;
  screened: number | null;
  /** Presumptive TB (symptoms or a suggestive X-ray), indicator 1.2. */
  presumptive: number | null;
  cxrDone: number | null;
  /** People eligible for a chest X-ray (every screened person). */
  cxrBase: number | null;
  abnormalCxr: number | null;
  /** People eligible for Truenat: presumptive TB (indicator 1.2), as the backend defines `tnEligible`. */
  tnEligible: number | null;
  naatTested: number | null;
  /** Bacteriologically confirmed TB. */
  bacConfirmed: number | null;
  detected: number | null;
  rifTested: number | null;
  /** Confirmed TB started on treatment (indicator 3.0). */
  treated: number | null;
  /** Drug-resistant TB diagnosed and on treatment; the last row shows only when the treated count is known. */
  drTb?: number | null;
  drTbTreated?: number | null;
}

const rate = (n: number | null, d: number | null) => n === null || d === null || d <= 0 ? null : n / d * 100;
const band = (value: number | null, benchmark: number): StatusBand | null =>
  value === null ? null : value >= benchmark ? "green" : value >= benchmark * 0.85 ? "amber" : "red";
const atLeast = (value: number | null, floor: number): StatusBand | null => value === null ? null : value >= floor ? "green" : "amber";
const fixed = (value: number | null) => value === null ? "—" : value.toFixed(1);
const num = formatIndianNumber;

/**
 * The Cascade benchmark table: labels, benchmarks and status bands live here once,
 * so sample and live data present the same indicators the same way.
 * A row whose counts are missing shows "—" and no status, never a made-up zero.
 */
export function cascadeBenchmarkRows(c: CascadeCounts): CascadeBenchmarkRow[] {
  const coverage = rate(c.screened, c.enumerated);
  const presumptivePct = rate(c.presumptive, c.screened);
  const cxrCoverage = rate(c.cxrDone, c.cxrBase);
  const abnormalPct = rate(c.abnormalCxr, c.cxrDone);
  const naatCompletion = rate(c.naatTested, c.tnEligible);
  const naatPositivity = rate(c.bacConfirmed, c.naatTested);
  const rifCoverage = rate(c.rifTested, c.bacConfirmed);
  // Same as Overview and the backend's noTx (2.0 − 3.0): everyone diagnosed is the base.
  const initiation = rate(c.treated, c.detected);
  const nns = c.screened !== null && c.detected !== null && c.detected > 0 ? Math.round(c.screened / c.detected) : null;
  const yieldPerLakh = c.screened !== null && c.detected !== null && c.screened > 0 ? c.detected * 100000 / c.screened : null;
  const notOnTreatment = c.detected !== null && c.treated !== null ? Math.max(c.detected - c.treated, 0) : null;
  const drTbInitiation = rate(c.drTbTreated ?? null, c.drTb ?? null);

  return [
    { step: "2 · Screening", indicator: "Screening coverage", definition: "Screened ÷ individuals enumerated", benchmark: "Programme aim ≥90%",
      result: formatPercent(coverage), numerator: num(c.screened), denominator: num(c.enumerated), status: band(coverage, 90) },
    { step: "", indicator: "Presumptive % of screened", definition: "Presumptive TB ÷ screened", benchmark: "NTEP ACF: ≥5% presumptive",
      result: formatPercent(presumptivePct), numerator: num(c.presumptive), denominator: num(c.screened), status: atLeast(presumptivePct, 5) },
    { step: "3 · Chest X-ray", indicator: "CXR coverage", definition: "CXR done ÷ screened", benchmark: "Programme aim ≥90%",
      result: formatPercent(cxrCoverage), numerator: num(c.cxrDone), denominator: num(c.cxrBase), status: band(cxrCoverage, 90) },
    { step: "", indicator: "Abnormal CXR %", definition: "Abnormal CXR ÷ CXR done", benchmark: "Monitor",
      result: formatPercent(abnormalPct), numerator: num(c.abnormalCxr), denominator: num(c.cxrDone), status: abnormalPct === null ? null : "blue" },
    { step: "4 · Sputum & NAAT", indicator: "NAAT completion", definition: "NAAT tested ÷ presumptive TB", benchmark: "NTEP ACF: ≥95% tested",
      result: formatPercent(naatCompletion), numerator: num(c.naatTested), denominator: num(c.tnEligible), status: band(naatCompletion, 95) },
    { step: "", indicator: "NAAT positivity", definition: "TB detected (bact) ÷ NAAT tested", benchmark: "NTEP ACF: ≥5%",
      result: formatPercent(naatPositivity), numerator: num(c.bacConfirmed), denominator: num(c.naatTested), status: atLeast(naatPositivity, 5) },
    { step: "4 · Diagnosis", indicator: "Number needed to screen", definition: "Screened ÷ TB detected", benchmark: "≤769 good · ≤1,538 acceptable",
      result: num(nns), numerator: num(c.screened), denominator: num(c.detected),
      status: nns === null ? null : nns <= 769 ? "green" : nns <= 1538 ? "amber" : "red" },
    { step: "", indicator: "TB yield per lakh screened", definition: "TB detected × 1,00,000 ÷ screened", benchmark: "Monitor",
      result: fixed(yieldPerLakh), numerator: num(c.detected), denominator: num(c.screened), status: yieldPerLakh === null ? null : "blue" },
    { step: "", indicator: "Rif-resistance tested", definition: "RIF result recorded ÷ bact-confirmed TB", benchmark: "NTEP: UDST for all diagnosed",
      result: formatPercent(rifCoverage), numerator: num(c.rifTested), denominator: num(c.bacConfirmed), status: band(rifCoverage, 95) },
    { step: "5 · Treatment", indicator: "Treatment initiation", definition: "Treatment initiated ÷ TB diagnosed", benchmark: "NTEP ACF: ≥95%",
      result: formatPercent(initiation), numerator: num(c.treated), denominator: num(c.detected), status: band(initiation, 95) },
    { step: "", indicator: "Diagnosed, not yet on treatment", definition: "TB diagnosed − treatment initiated", benchmark: "Target 0",
      result: num(notOnTreatment), numerator: "–", denominator: "–", status: notOnTreatment === null ? null : notOnTreatment === 0 ? "green" : "red" },
    ...(c.drTbTreated != null ? [{ step: "", indicator: "RR/MDR-TB treatment initiation", definition: "RR/MDR-TB on treatment ÷ RR/MDR-TB diagnosed", benchmark: "NTEP: all diagnosed on treatment",
      result: formatPercent(drTbInitiation), numerator: num(c.drTbTreated), denominator: num(c.drTb ?? null), status: band(drTbInitiation, 95) }] : []),
  ];
}
