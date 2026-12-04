import { selectDistricts } from "./legacyRows";
import { QUARTER_DAYS_ELAPSED, QUARTER_DAYS_TOTAL } from "./legacyRows";
import type { Filters } from "@/types/filters";
import type { Scope } from "@/types/session";
import type { FcsdsData, FcsdsIndicator, FcsdsSplit } from "@/types/fcsds";

/**
 * Month shares of the quarter's actual. Q4 runs Oct–Dec, so the quarter actual
 * is Oct + Nov; September is shown for context only and is NOT part of it —
 * that is how the prototype's sheet reads, and why Sep + Oct + Nov overshoots
 * the quarter total.
 */
const SEP_SHARE = 0.453382;
const OCT_SHARE = 0.56584;
const NOV_SHARE = 0.43416;

/** Shares taken from the prototype's own sex and age splits. */
const MALE = 0.500312;
const FEMALE = 0.499688;
const AGE_UNDER_15 = 0.315789;
const AGE_OVER_15 = 0.684211;

/** Ratios that are fixed in the prototype's dataset. */
const ASYMPTOMATIC_OF_DETECTED = 1039 / 2467;
const NEW_RELAPSE_OF_TREATED = 2041 / 2144;
const BACT_TREATED_OF_TREATED = 1671 / 2144;

/** National Q4 targets from the FC-SDS monitoring workbook. */
const TARGETS: Record<string, number> = {
  "1.0": 930000, "1.1": 902100, "1.2": 93000, "1.3": 46500, "1.4": 88350,
  "2.0": 3720, "2.1": 1860, "2.2": 2604,
  "3.3": 3534, "3.4": 3181,
  "4.0": 2474, "4.1": 99,
};

export function deriveFcsds(filters: Filters, scope: Scope): FcsdsData {
  const rows = selectDistricts(filters, scope);
  const sum = (pick: (r: (typeof rows)[number]) => number) => rows.reduce((t, r) => t + pick(r), 0);

  const screened = sum((r) => r.screened);
  const cxrDone = sum((r) => r.cxrDone);
  const presumptive = sum((r) => r.presumptive);
  const symptomatic = sum((r) => r.symptomatic);
  const naatTested = sum((r) => r.naatTested);
  const treated = sum((r) => r.treated);
  const rifTested = sum((r) => r.rifTested);
  const drTb = sum((r) => r.drTb);
  const drTbTreated = sum((r) => r.drTbTreated);
  const detected = sum((r) => r.dsConfirmed + r.drTb + r.clinical);
  const bacConfirmed = sum((r) => r.dsConfirmed + r.drTb);

  const cxrOnlyPresumptive = Math.max(presumptive - symptomatic, 0);
  const asymptomaticTb = Math.round(detected * ASYMPTOMATIC_OF_DETECTED);
  const bactTreated = Math.round(treated * BACT_TREATED_OF_TREATED);
  const clinicalTreated = treated - bactTreated;
  const newRelapse = Math.round(treated * NEW_RELAPSE_OF_TREATED);

  // Targets scale with the share of the programme in view.
  const nationalScreened = 487538;
  const share = nationalScreened > 0 ? screened / nationalScreened : 0;
  const targetFor = (id: string) =>
    TARGETS[id] === undefined ? null : Math.max(Math.round(TARGETS[id] * share), 0);

  const paceDenominator = QUARTER_DAYS_ELAPSED / QUARTER_DAYS_TOTAL;
  const expectedTodayPct = paceDenominator * 100;

  const sep = (v: number) => Math.round(v * SEP_SHARE);
  const oct = (v: number) => Math.round(v * OCT_SHARE);
  const nov = (v: number) => v - oct(v); // so Oct + Nov always equals the quarter actual

  function splitsFor(id: string, actual: number, includeSetting = false): FcsdsSplit[] {
    const make = (suffix: string, label: string, value: number): FcsdsSplit => ({
      id: `${id}.${suffix}`,
      label,
      actual: value,
      sep: sep(value),
      oct: oct(value),
      nov: nov(value),
    });
    const splits = [
      make("1", "Male", Math.round(actual * MALE)),
      make("2", "Female", actual - Math.round(actual * MALE)),
      make("3", "≤15 years", Math.round(actual * AGE_UNDER_15)),
      make("4", ">15 years", actual - Math.round(actual * AGE_UNDER_15)),
    ];
    if (includeSetting) splits.push(make("5", "At community level", actual));
    return splits;
  }

  function indicator(
    id: string,
    guide: number,
    label: string,
    actual: number,
    disagg: string,
    opts: { note?: string; defect?: string; splits?: boolean; setting?: boolean } = {}
  ): FcsdsIndicator {
    const target = targetFor(id);
    return {
      id,
      guide,
      label,
      disagg,
      type: "count",
      note: opts.note,
      defect: opts.defect,
      target,
      actual,
      pacePct: target && target > 0 ? (actual / (target * paceDenominator)) * 100 : null,
      sep: sep(actual),
      oct: oct(actual),
      nov: nov(actual),
      splits: opts.splits ? splitsFor(id, actual, opts.setting) : undefined,
    };
  }

  /** An indicator the programme genuinely cannot report yet — never a zero. */
  function unavailable(
    id: string,
    guide: number,
    label: string,
    disagg: string,
    reason: string,
    type: "count" | "rate" = "count"
  ): FcsdsIndicator {
    return {
      id, guide, label, disagg, type,
      target: null, actual: null, pacePct: null,
      sep: null, oct: null, nov: null, unavailableReason: reason,
    };
  }

  // Disaggregation sets, from the indicator dictionary.
  const MFA = "M/F; \u226415, >15";
  const MFAC = "M/F; \u226415, >15; Facility/Community";
  const MF5 = "M/F; \u22645, >5";
  const AGE16 = "16 age-sex cells: M/F \u00d7 0\u20134, 5\u201314, 15\u201324, 25\u201334, 35\u201344, 45\u201354, 55\u201364, \u226565";

  const sections: FcsdsData["sections"] = [
    {
      title: "Section 1 — Screening and testing",
      indicators: [
        indicator("1.0", 1, "Number of people screened for TB", screened, MFAC, { splits: true, setting: true }),
        indicator("1.1", 2, "Number of people screened with CXR", cxrDone, MFAC, { splits: true }),
        indicator("1.2", 3, "Number of people with presumptive TB", presumptive, MFAC, { splits: true }),
        indicator("1.3", 4, "Presumptive TB identified on CXR abnormality without symptoms", cxrOnlyPresumptive, MFAC),
        indicator("1.4", 5, "Presumptive TB who received diagnostic testing", naatTested, MFA),
        indicator("1.5", 6, "Among those tested, number who received a rapid molecular test", naatTested, MFA, {
          note: "TrueNat — all testing in camps is molecular",
          defect: "D2 — the source logic is identical to 1.4, so this can never differ from it",
        }),
      ],
    },
    {
      title: "Section 2 — Diagnosis",
      indicators: [
        indicator("2.0", 7, "Number of people detected with TB (all forms)", detected, MFA, {
          splits: true,
          defect: "D1 — the source logic counts only bacteriologically confirmed cases, which drops clinical and extrapulmonary TB and makes 2.0 equal 2.2. Shown here as all forms, per the guide definition",
        }),
        indicator("2.1", 8, "TB diagnosed out of presumptive identified only on X-ray (asymptomatic TB)", asymptomaticTb, MFA),
        indicator("2.2", 9, "Number of bacteriologically confirmed pulmonary TB", bacConfirmed, MFA),
      ],
    },
    {
      title: "Section 3 — Treatment initiation",
      indicators: [
        indicator("3.0", 10, "Bacteriologically confirmed TB started on treatment", bactTreated, MFA, { splits: true }),
        indicator("3.1", 11, "Bacteriologically negative (clinical TB) started on treatment", clinicalTreated, MFA, {
          defect: "D3 — no logic is defined for this indicator. Derived here as 3.3 minus 3.0, which is an assumption, not a measurement",
        }),
        indicator("3.2", 12, "Extrapulmonary TB started on treatment", 0, MFA, {
          note: "Not recorded by camp teams",
          defect: "D3 — no logic is defined. Shown as zero because camps do not diagnose extrapulmonary TB, not because the true value is zero",
        }),
        indicator("3.3", 13, "All forms of TB cases started treatment", treated, MFA),
        indicator("3.4", 14, "New and relapse pulmonary TB started on treatment", newRelapse, AGE16, {
          defect: "D8 — this indicator alone uses eight age bands; the split shown here is the standard one",
        }),
      ],
    },
    {
      title: "Section 4 — Drug-resistant TB",
      indicators: [
        indicator("4.0", 15, "Bact. positive TB that received rifampicin resistance testing", rifTested, MFA, { splits: true }),
        indicator("4.1", 16, "RR/MDR-TB diagnosed", drTb, MFA, { splits: true }),
        indicator("5.0", 17, "RR/MDR-TB started on treatment", drTbTreated, MFA, { splits: true }),
      ],
    },
    {
      title: "Section 5 — Treatment outcomes",
      indicators: [
        unavailable("6.0", 18, "DS-TB treatment success rate", MFA,
          "Cohort outcome — due roughly 6 months after treatment start", "rate"),
        unavailable("7.0", 19, "DR-TB treatment success rate", MFA,
          "Cohort outcome — due after the DR-TB regimen ends", "rate"),
      ],
    },
    {
      title: "Section 6 — TPT screening, eligibility, initiation and completion",
      indicators: [
        unavailable("8.0", 20, "People screened for TPT among contacts", MF5,
          "Contact investigation not captured by camp teams"),
        unavailable("8.1", 21, "Active TB diagnosed among contacts screened for TPT", MF5,
          "Contact investigation not captured by camp teams"),
        unavailable("8.2", 22, "People screened for TPT among PLHIV", MF5,
          "PLHIV status not captured by camp teams"),
        unavailable("8.3", 23, "People screened for TPT among other risk groups", MF5,
          "Risk-group screening not captured by camp teams"),
        unavailable("8.4", 24, "People eligible for TPT among contacts", MF5,
          "Contact investigation not captured by camp teams"),
        unavailable("8.5", 25, "People eligible for TPT among PLHIV", MFA,
          "PLHIV status not captured by camp teams"),
        unavailable("8.6", 26, "People eligible for TPT among other risk groups", MF5,
          "Risk-group screening not captured by camp teams"),
        unavailable("9.0", 27, "People started on TPT (overall)", "Not routinely disaggregated",
          "TPT initiation not in the live datasets"),
        unavailable("9.1", 28, "People started TPT among contacts", MF5,
          "TPT initiation not in the live datasets"),
        unavailable("9.2", 29, "People started TPT among PLHIV", MF5,
          "TPT initiation not in the live datasets"),
        unavailable("9.3", 30, "People started TPT among other risk groups", MF5,
          "TPT initiation not in the live datasets"),
        unavailable("10.0", 31, "TPT completion among contacts", MF5,
          "Completion is due after the TPT course ends", "rate"),
        unavailable("10.1", 32, "TPT completion among PLHIV", MF5,
          "Completion is due after the TPT course ends", "rate"),
        unavailable("10.2", 33, "TPT completion among other risk groups", MF5,
          "Completion is due after the TPT course ends", "rate"),
      ],
    },
  ];

  const CHART_IDS = ["1.0", "1.1", "1.2", "1.3", "1.4", "2.0", "2.1", "2.2", "3.3", "3.4", "4.0", "4.1"];
  const CHART_LABELS: Record<string, string> = {
    "1.0": "1.0 screened for TB",
    "1.1": "1.1 screened with CXR",
    "1.2": "1.2 with presumptive TB",
    "1.3": "1.3 Presumptive on CXR only",
    "1.4": "1.4 Presumptive TB tested",
    "2.0": "2.0 detected with TB",
    "2.1": "2.1 Asymptomatic TB diagnosed",
    "2.2": "2.2 Bact. confirmed pulmonary",
    "3.3": "3.3 All forms started treatment",
    "3.4": "3.4 New and relapse started",
    "4.0": "4.0 RIF resistance tested",
    "4.1": "4.1 RR/MDR-TB diagnosed",
  };

  const allIndicators = sections.flatMap((s) => s.indicators);
  const quarterAchievement = CHART_IDS.map((id) => {
    const ind = allIndicators.find((i) => i.id === id);
    const pct = ind?.target && ind.target > 0 && ind.actual !== null
      ? (ind.actual / ind.target) * 100
      : 0;
    return { id, label: CHART_LABELS[id], pctOfTarget: pct };
  });

  const withTarget = allIndicators.filter((i) => i.pacePct !== null);
  const onPace = withTarget.filter((i) => (i.pacePct ?? 0) >= 95).length;

  const months = ["Sep", "Oct", "Nov (to 25th)"];
  const pick = (v: number) => [sep(v), oct(v), nov(v)];

  const screenedByMonth = pick(screened);
  const cxrByMonth = pick(cxrDone);
  const presumptiveByMonth = pick(presumptive);
  const detectedByMonth = pick(detected);
  const treatedByMonth = pick(treated);
  const drTbByMonth = pick(drTb);

  return {
    quarterAchievement,
    expectedTodayPct,
    daysElapsed: QUARTER_DAYS_ELAPSED,
    daysInQuarter: QUARTER_DAYS_TOTAL,
    monthlyVolumes: months.map((month, i) => ({
      month,
      screened: screenedByMonth[i],
      cxr: cxrByMonth[i],
      presumptive: presumptiveByMonth[i],
    })),
    monthlyCases: months.map((month, i) => ({
      month,
      detected: detectedByMonth[i],
      treated: treatedByMonth[i],
      drTb: drTbByMonth[i],
    })),
    sections,
    indicatorsOnPace: onPace,
    indicatorsWithTarget: withTarget.length,
  };
}
