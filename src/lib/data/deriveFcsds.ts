import { FCSDS_SECTIONS, QUARTER_ROWS } from "@/lib/programme/indicatorDefinitions";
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

/** Shares taken from the prototype's own sex and age splits. */
const MALE = 0.500312;
const AGE_UNDER_15 = 0.315789;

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
      months: [sep(value), oct(value), nov(value)],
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
      months: [sep(actual), oct(actual), nov(actual)],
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
      months: [null, null, null], unavailableReason: reason,
    };
  }

  const actuals: Record<string, number> = {
    "1.0": screened, "1.1": cxrDone, "1.2": presumptive, "1.3": cxrOnlyPresumptive,
    "1.4": naatTested, "1.5": naatTested, "2.0": detected, "2.1": asymptomaticTb,
    "2.2": bacConfirmed, "3.0": bactTreated, "3.1": clinicalTreated, "3.2": 0,
    "3.3": treated, "3.4": newRelapse, "4.0": rifTested, "4.1": drTb, "5.0": drTbTreated,
  };
  const splitIds = ["1.0", "1.1", "1.2", "2.0", "3.0", "4.0", "4.1", "5.0"];
  const sections: FcsdsData["sections"] = FCSDS_SECTIONS.map((section) => ({
    title: section.title,
    indicators: section.indicators.map((definition) => actuals[definition.id] !== undefined
      ? indicator(definition.id, definition.guide, definition.label, actuals[definition.id], definition.disagg, {
        note: definition.note, defect: definition.defect, splits: splitIds.includes(definition.id), setting: definition.id === "1.0",
      })
      : unavailable(definition.id, definition.guide, definition.label, definition.disagg, definition.unavailableReason!, definition.type)),
  }));

  const allIndicators = sections.flatMap((s) => s.indicators);
  const quarterAchievement = QUARTER_ROWS.map(({ id, label }) => {
    const ind = allIndicators.find((i) => i.id === id);
    const pct = ind?.target && ind.target > 0 && ind.actual !== null
      ? (ind.actual / ind.target) * 100
      : 0;
    return { id, label, pctOfTarget: pct };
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
    quarterLabel: "Q4 2026 (Oct – Dec)", quarterName: "Q4", monthLabels: ["Sep", "Oct", "Nov*"],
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
