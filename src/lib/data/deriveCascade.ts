import { selectDistricts } from "./legacyRows";
import { PERIOD_FACTOR } from "./legacyRows";
import type { Filters } from "@/types/filters";
import type { Scope } from "@/types/session";
import type { CascadeData, CascadeGroupRow } from "@/types/cascade";
import type { StatusBand } from "@/types/overview";
import { formatIndianNumber } from "@/lib/utils/format";

function rate(numerator: number, denominator: number): number {
  return denominator > 0 ? (numerator / denominator) * 100 : 0;
}

function band(value: number, benchmark: number): StatusBand {
  if (value >= benchmark) return "green";
  if (value >= benchmark * 0.85) return "amber";
  return "red";
}

/**
 * Demographic shares, taken from the prototype's own "Cascade by sex" and
 * "Cascade by age group" panels. Each stage has its own share because groups
 * drop out of the cascade at different rates — that is the point of the panel.
 */
const SEX_SHARES = {
  Male: { enumerated: 0.500429, screened: 0.500312, presumptive: 0.531595, bactTreated: 0.533214 },
  Female: { enumerated: 0.499571, screened: 0.499688, presumptive: 0.468405, bactTreated: 0.466786 },
};

const AGE_SHARES = {
  "0–15 years": { enumerated: 0.325483, screened: 0.315789, presumptive: 0.059911, bactTreated: 0.061041 },
  "16 years and above": { enumerated: 0.674517, screened: 0.684211, presumptive: 0.940089, bactTreated: 0.938959 },
};

/** Bacteriologically confirmed TB started on treatment (FC-SDS indicator 3.0). */
const BACT_TREATED_OF_ALL = 1671 / 2144;

/** Share of the quarter's volume that landed in each month. */
const MONTH_SHARES = [
  { month: "Sep 2026", share: 0.3 },
  { month: "Oct 2026", share: 0.37 },
  { month: "Nov 2026", share: 0.33 },
];

export function deriveCascade(filters: Filters, scope: Scope): CascadeData {
  const rows = selectDistricts(filters, scope);
  const factor = PERIOD_FACTOR[filters.period] ?? 1;
  const scaled = (v: number) => Math.round(v * factor);
  const sum = (pick: (r: (typeof rows)[number]) => number) => scaled(rows.reduce((t, r) => t + pick(r), 0));

  const enumerated = sum((r) => r.enumerated);
  const screened = sum((r) => r.screened);
  const cxrDone = sum((r) => r.cxrDone);
  const abnormalCxr = sum((r) => r.abnormalCxr);
  const symptomatic = sum((r) => r.symptomatic);
  const presumptive = sum((r) => r.presumptive);
  const sputum = sum((r) => r.sputumCollected);
  const naatTested = sum((r) => r.naatTested);
  const dsConfirmed = sum((r) => r.dsConfirmed);
  const drTb = sum((r) => r.drTb);
  const clinical = sum((r) => r.clinical);
  const treated = sum((r) => r.treated);
  const rifTested = sum((r) => r.rifTested);

  const detected = dsConfirmed + drTb + clinical;
  const bacConfirmed = dsConfirmed + drTb;
  const notOnTreatment = Math.max(detected - treated, 0);

  const coverage = rate(screened, enumerated);
  const symptomaticPct = rate(symptomatic, screened);
  const cxrCoverage = rate(cxrDone, screened);
  const abnormalPct = rate(abnormalCxr, cxrDone);
  const naatCompletion = rate(naatTested, sputum);
  const naatPositivity = rate(bacConfirmed, naatTested);
  const rifCoverage = rate(rifTested, bacConfirmed);
  const treatmentInitiation = rate(treated, detected);
  const nns = detected > 0 ? Math.round(screened / detected) : 0;
  const yieldPerLakh = screened > 0 ? (detected * 100000) / screened : 0;

  const pct = (v: number) => `${v.toFixed(1)}%`;
  const num = (v: number) => formatIndianNumber(v);

  const benchmarkTable: CascadeData["benchmarkTable"] = [
    {
      step: "2 · Screening", indicator: "Screening coverage",
      definition: "Screened ÷ individuals enumerated", benchmark: "Programme aim ≥90%",
      result: pct(coverage), numerator: num(screened), denominator: num(enumerated),
      status: band(coverage, 90),
    },
    {
      step: "", indicator: "Symptomatic % of screened",
      definition: "Symptomatic ÷ screened", benchmark: "NTEP ACF: ≥5% presumptive",
      result: pct(symptomaticPct), numerator: num(symptomatic), denominator: num(screened),
      status: symptomaticPct >= 5 ? "green" : "amber",
    },
    {
      step: "3 · Chest X-ray", indicator: "CXR coverage",
      definition: "CXR done ÷ screened", benchmark: "Programme aim ≥90%",
      result: pct(cxrCoverage), numerator: num(cxrDone), denominator: num(screened),
      status: band(cxrCoverage, 90),
    },
    {
      step: "", indicator: "Abnormal CXR %",
      definition: "Abnormal CXR ÷ CXR done", benchmark: "Monitor",
      result: pct(abnormalPct), numerator: num(abnormalCxr), denominator: num(cxrDone),
      status: "blue",
    },
    {
      step: "4 · Sputum & NAAT", indicator: "NAAT completion",
      definition: "NAAT tested ÷ sputum collected", benchmark: "NTEP ACF: ≥95% tested",
      result: pct(naatCompletion), numerator: num(naatTested), denominator: num(sputum),
      status: band(naatCompletion, 95),
    },
    {
      step: "", indicator: "NAAT positivity",
      definition: "TB detected (bact) ÷ NAAT tested", benchmark: "NTEP ACF: ≥5%",
      result: pct(naatPositivity), numerator: num(bacConfirmed), denominator: num(naatTested),
      status: naatPositivity >= 5 ? "green" : "amber",
    },
    {
      step: "4 · Diagnosis", indicator: "Number needed to screen",
      definition: "Screened ÷ TB detected", benchmark: "≤769 good · ≤1,538 acceptable",
      result: num(nns), numerator: num(screened), denominator: num(detected),
      status: nns <= 769 ? "green" : nns <= 1538 ? "amber" : "red",
    },
    {
      step: "", indicator: "TB yield per lakh screened",
      definition: "TB detected × 1,00,000 ÷ screened", benchmark: "Monitor",
      result: yieldPerLakh.toFixed(1), numerator: num(detected), denominator: num(screened),
      status: "blue",
    },
    {
      step: "", indicator: "Rif-resistance tested",
      definition: "RIF result recorded ÷ bact-confirmed TB", benchmark: "NTEP: UDST for all diagnosed",
      result: pct(rifCoverage), numerator: num(rifTested), denominator: num(bacConfirmed),
      status: band(rifCoverage, 95),
    },
    {
      step: "5 · Treatment", indicator: "Treatment initiation",
      definition: "Treatment initiated ÷ TB detected", benchmark: "NTEP ACF: ≥95%",
      result: pct(treatmentInitiation), numerator: num(treated), denominator: num(detected),
      status: band(treatmentInitiation, 95),
    },
    {
      step: "", indicator: "Diagnosed, not yet on treatment",
      definition: "TB detected − treatment initiated", benchmark: "Target 0",
      result: num(notOnTreatment), numerator: "–", denominator: "–",
      status: notOnTreatment === 0 ? "green" : "red",
    },
  ];

  const bactTreated = Math.round(treated * BACT_TREATED_OF_ALL);

  const group = (
    label: string,
    shares: { enumerated: number; screened: number; presumptive: number; bactTreated: number }
  ): CascadeGroupRow => {
    const groupEnumerated = Math.round(enumerated * shares.enumerated);
    const groupScreened = Math.round(screened * shares.screened);
    const groupPresumptive = Math.round(presumptive * shares.presumptive);
    return {
      group: label,
      stageShares: [
        { stage: "Enumerated", share: shares.enumerated * 100 },
        { stage: "Screened", share: shares.screened * 100 },
        { stage: "Presumptive", share: shares.presumptive * 100 },
        { stage: "Started treatment", share: shares.bactTreated * 100 },
      ],
      enumerated: groupEnumerated,
      enumeratedShare: rate(groupEnumerated, enumerated),
      screened: groupScreened,
      screenedShare: rate(groupScreened, screened),
      coverage: rate(groupScreened, groupEnumerated),
      presumptive: groupPresumptive,
      presumptivePct: rate(groupPresumptive, groupScreened),
      startedTreatment: Math.round(bactTreated * shares.bactTreated),
    };
  };

  return {
    benchmarkTable,

    bySex: [group("Male", SEX_SHARES.Male), group("Female", SEX_SHARES.Female)],

    byAge: [
      group("0–15 years", AGE_SHARES["0–15 years"]),
      group("16 years and above", AGE_SHARES["16 years and above"]),
    ],

    summary: rows.map((r) => ({
      state: r.state,
      district: r.district,
      enumerated: scaled(r.enumerated),
      screened: scaled(r.screened),
      coverage: rate(r.screened, r.enumerated),
      cxrDone: scaled(r.cxrDone),
      abnormalCxr: scaled(r.abnormalCxr),
      sputum: scaled(r.sputumCollected),
      naatTested: scaled(r.naatTested),
      detected: scaled(r.dsConfirmed + r.drTb + r.clinical),
      treated: scaled(r.treated),
    })),

    monthlyProgress: MONTH_SHARES.map((m) => ({
      month: m.month,
      enumerated: Math.round(enumerated * m.share),
      screened: Math.round(screened * m.share),
      cxrDone: Math.round(cxrDone * m.share),
      sputumCollected: Math.round(sputum * m.share),
    })),
  };
}
