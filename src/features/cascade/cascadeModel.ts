import type { BreakdownData, IndicatorsData, UnscreenedData } from "@/lib/api/contracts/dashboard";
import type { OutcomesResponse } from "@/types/live";
import type { CascadeData, CascadeGroupRow, MonthlyProgressRow } from "@/types/cascade";
import { cascadeBenchmarkRows } from "@/lib/programme/cascadeBenchmarks";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const share = (n: number, d: number | null) => d === null || d <= 0 ? null : n / d * 100;
/** "2026-11-12" to "12 Nov". */
const dayLabel = (iso: string) => `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`;

/**
 * Sex and age panels from the indicator breakdowns (1.0 screened, 1.2 presumptive, 3.0 treated).
 * `enumerated` is optional per group: the API sends registered people only as a total and as not-yet-screened by sex.
 */
function groupRows(
  indicators: IndicatorsData, enumeratedTotal: number | null,
  groups: { label: string; part: number; enumerated: number | null }[],
): CascadeGroupRow[] {
  const find = (code: string) => indicators.indicators.find((indicator) => indicator.code === code);
  const total = (code: string) => find(code)?.value ?? null;
  const part = (code: string, n: number) => find(code)?.breakdown?.find((row) => row.code === `${code}.${n}`)?.value ?? null;
  const screenedTotal = total("1.0"), presumptiveTotal = total("1.2"), treatedTotal = total("3.0");
  // Registered people per group come with the screened split (indicator 1.0); the caller's figure is the fallback.
  const registeredIn = (n: number, fallback: number | null) => find("1.0")?.breakdown?.find((row) => row.code === `1.0.${n}`)?.enumerated ?? fallback;
  return groups.flatMap(({ label, part: n, enumerated: fallback }): CascadeGroupRow[] => {
    const enumerated = registeredIn(n, fallback);
    const screened = part("1.0", n), presumptive = part("1.2", n), treated = part("3.0", n);
    if (screened === null || presumptive === null || treated === null) return [];
    const stages = [
      ...(enumerated !== null ? [{ stage: "Enumerated", share: share(enumerated, enumeratedTotal) ?? 0 }] : []),
      { stage: "Screened", share: share(screened, screenedTotal) ?? 0 },
      { stage: "Presumptive", share: share(presumptive, presumptiveTotal) ?? 0 },
      { stage: "Started treatment", share: share(treated, treatedTotal) ?? 0 },
    ];
    return [{
      group: label, stageShares: stages,
      enumerated, enumeratedShare: enumerated === null ? null : share(enumerated, enumeratedTotal),
      screened, screenedShare: share(screened, screenedTotal) ?? 0,
      coverage: enumerated === null ? null : share(screened, enumerated),
      presumptive, presumptivePct: share(presumptive, screened), startedTreatment: treated,
    }];
  });
}

function monthlyRows(indicators: IndicatorsData): MonthlyProgressRow[] {
  const monthly = (code: string) => indicators.indicators.find((indicator) => indicator.code === code)?.monthly;
  const screened = monthly("1.0"), cxr = monthly("1.1");
  if (!screened) return [];
  return Object.keys(screened).sort().map((key) => ({
    month: `${MONTHS[Number(key.slice(5)) - 1]} ${key.slice(0, 4)}`,
    enumerated: indicators.enumerated?.monthly[key] ?? null, screened: screened[key], cxrDone: cxr?.[key] ?? 0,
    sputumCollected: indicators.sputumCollectedMonthly?.[key] ?? null,
  }));
}

/**
 * Translates the documented API responses into the Cascade page.
 * Sex, age and monthly come from the indicator breakdowns; without them those panels stay empty, never invented.
 */
export function cascadeModel(
  outcomes: OutcomesResponse,
  sources: { unscreened?: UnscreenedData; districts?: BreakdownData; indicators?: IndicatorsData } = {},
): CascadeData {
  const o = outcomes;
  const states = new Map<string, number>();
  const { unscreened, indicators } = sources;
  const screenedBySex = (n: number) => indicators?.indicators.find((i) => i.code === "1.0")?.breakdown?.find((row) => row.code === `1.0.${n}`)?.value;
  // Registered people by sex = screened + not yet screened (the two add up to the registered total).
  const registered = (n: number, notScreened: number | undefined) =>
    unscreened && notScreened !== undefined && screenedBySex(n) !== undefined ? screenedBySex(n)! + notScreened : null;
  const enumeratedTotal = indicators?.enumerated?.total ?? unscreened?.enumerated ?? null;
  const rows = (sources.districts?.rows ?? []).map((row, index) => {
    const state = row.parentName ?? "";
    if (!states.has(state)) states.set(state, index);
    return { row, state };
  });
  return {
    benchmarkTable: cascadeBenchmarkRows({
      enumerated: sources.unscreened?.enumerated ?? null, screened: o.screened, presumptive: o.presumptive,
      cxrDone: o.cxr, cxrBase: o.cxrEligible, abnormalCxr: o.abnormalCxr,
      sputumCollected: o.sputumCollected, naatTested: o.truenat, bacConfirmed: o.conf,
      detected: o.tbDetected, rifTested: o.rif, treated: o.treated, drTb: o.drtb, drTbTreated: o.drtbTreated,
    }),
    bySex: indicators ? groupRows(indicators, enumeratedTotal, [
      { label: "Male", part: 1, enumerated: registered(1, unscreened?.male) },
      { label: "Female", part: 2, enumerated: registered(2, unscreened?.female) },
    ]) : [],
    // Registered people by age come with the screened split when the API sends them; otherwise the panel shows none.
    byAge: indicators ? groupRows(indicators, enumeratedTotal, [
      { label: "0–15 years", part: 3, enumerated: null },
      { label: "16 years and above", part: 4, enumerated: null },
    ]) : [],
    // Keep each state's districts together (the table names a state only on its first district).
    summary: rows
      .sort((a, b) => (states.get(a.state)! - states.get(b.state)!))
      .map(({ row, state }) => ({
        state, district: row.name, enumerated: row.enumerated, screened: row.screened, coverage: row.coverage,
        cxrDone: row.cxr, abnormalCxr: row.abnormalCxr, sputum: row.sputum, naatTested: row.truenat,
        detected: row.detected, treated: row.treated,
      })),
    monthlyProgress: indicators ? monthlyRows(indicators) : [],
    ...(indicators?.period.from && indicators.period.to ? { monthlyPeriod: `${dayLabel(indicators.period.from)} – ${dayLabel(indicators.period.to)} ${indicators.period.to.slice(0, 4)}` } : {}),
  };
}
