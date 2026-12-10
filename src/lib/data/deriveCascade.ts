import { selectDistricts } from "./legacyRows";
import { PERIOD_FACTOR } from "./legacyRows";
import type { Filters } from "@/types/filters";
import type { Scope } from "@/types/session";
import type { CascadeData, CascadeGroupRow } from "@/types/cascade";
import { cascadeBenchmarkRows } from "@/lib/programme/cascadeBenchmarks";

function rate(numerator: number, denominator: number): number {
  return denominator > 0 ? (numerator / denominator) * 100 : 0;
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

  const benchmarkTable = cascadeBenchmarkRows({
    enumerated, screened, symptomatic, cxrDone, cxrBase: screened, abnormalCxr, sputumCollected: sputum,
    naatTested, bacConfirmed, detected, rifTested, treated,
  });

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
