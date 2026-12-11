import type { IndicatorsData } from "@/lib/api/contracts/dashboard";
import type { FcsdsData, FcsdsSplit } from "@/types/fcsds";
import { FCSDS_SECTIONS, QUARTER_ROWS } from "@/lib/programme/indicatorDefinitions";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** Breakdown rows are coded `<indicator>.<n>`. Not-recorded rows show only when someone is in them. */
const SPLIT_LABELS: Record<string, string> = {
  "1": "Male", "2": "Female", "6": "Transgender", "7": "Sex not recorded",
  "3": "≤15 years", "4": ">15 years", "8": "Age not recorded", "5": "At community level",
};
const SPLIT_ORDER = ["1", "2", "6", "7", "3", "4", "8", "5"];
const ONLY_IF_PRESENT = new Set(["6", "7", "8"]);

const dayCount = (iso: string) => Math.floor(Date.parse(iso) / 86_400_000);

/** The calendar quarter the API reports, or the one holding the period end when an older API sends none. */
function quarterOf(data: IndicatorsData) {
  if (data.quarter) return data.quarter;
  const end = data.period.to;
  if (!end) return null;
  const startMonth = Math.floor((Number(end.slice(5, 7)) - 1) / 3) * 3;
  const year = Number(end.slice(0, 4));
  const from = `${year}-${String(startMonth + 1).padStart(2, "0")}-01`;
  const last = new Date(Date.UTC(year, startMonth + 3, 0)).toISOString().slice(0, 10);
  return { from, to: last, daysElapsed: Math.max(dayCount(end) - dayCount(from) + 1, 0), daysInQuarter: dayCount(last) - dayCount(from) + 1 };
}

/** "2026-10" … "2026-12" for a quarter. */
function monthKeys(from: string, to: string): string[] {
  const keys: string[] = [];
  for (let y = Number(from.slice(0, 4)), m = Number(from.slice(5, 7)); `${y}-${String(m).padStart(2, "0")}` <= to.slice(0, 7); m === 12 ? (y += 1, m = 1) : (m += 1)) {
    keys.push(`${y}-${String(m).padStart(2, "0")}`);
  }
  return keys;
}

/**
 * API totals join by workbook code. Targets are not invented: the API sends none, so pace stays empty.
 * Actuals cover the period the API was asked for. That is "the quarter so far" only when the period starts on the
 * quarter's first day and runs to today; for any other period the heading and footnote say which dates they cover.
 */
export function indicatorsModel(data: IndicatorsData): FcsdsData {
  const quarter = quarterOf(data);
  const keys = quarter ? monthKeys(quarter.from, quarter.to) : [];
  const end = data.period.to;
  const partialKey = end && Number(end.slice(8, 10)) < new Date(Date.UTC(Number(end.slice(0, 4)), Number(end.slice(5, 7)), 0)).getUTCDate() ? end.slice(0, 7) : null;
  const name = (key: string) => MONTHS[Number(key.slice(5, 7)) - 1];
  const monthLabels = keys.map((key) => `${name(key)}${key === partialKey ? "*" : ""}`);
  const byCode = (code: string) => data.indicators.find((row) => row.code === code);
  const monthly = (code: string) => byCode(code)?.monthly;
  const series = (code: string) => {
    const counts = monthly(code);
    return keys.map((key) => counts?.[key] ?? null);
  };
  const volumeMonths = keys.filter((key) => monthly("1.0")?.[key] !== undefined);
  const caseMonths = keys.filter((key) => monthly("2.0")?.[key] !== undefined);
  const label = (key: string) => `${name(key)}${key === partialKey ? " (to date)" : ""}`;
  const at = (code: string, key: string) => monthly(code)?.[key] ?? null;

  const splitsFor = (code: string, includeSetting: boolean): FcsdsSplit[] | undefined => {
    const rows = byCode(code)?.breakdown;
    if (!rows?.length) return undefined;
    const splits = SPLIT_ORDER.flatMap((n): FcsdsSplit[] => {
      const row = rows.find((part) => part.code === `${code}.${n}`);
      if (!row || (ONLY_IF_PRESENT.has(n) && row.value === 0) || (n === "5" && !includeSetting)) return [];
      return [{ id: row.code, label: SPLIT_LABELS[n], actual: row.value, months: keys.map((key) => row.monthly?.[key] ?? null) }];
    });
    return splits.length ? splits : undefined;
  };

  const start = data.period.from;
  // An unknown period (older API) is treated as the quarter so far, as before.
  const quarterSoFar = !quarter || !start || !end || (start === quarter.from && dayCount(end) - dayCount(quarter.from) + 1 >= quarter.daysElapsed);
  const withYear = Boolean(start && end && start.slice(0, 4) !== end.slice(0, 4));
  const day = (iso: string) => `${Number(iso.slice(8, 10))} ${name(iso.slice(0, 7))}${withYear ? ` ${iso.slice(0, 4)}` : ""}`;
  const rangeLabel = quarterSoFar || !start || !end ? null : `${day(start)} – ${day(end)}`;
  const quarterNumber = quarter ? Math.floor((Number(quarter.from.slice(5, 7)) - 1) / 3) + 1 : null;
  const partialNote = end && partialKey
    ? `* ${name(partialKey)} to date (${Number(end.slice(8, 10))} ${name(partialKey)}). ` : "";
  return {
    quarterLabel: quarter ? `Q${quarterNumber} ${quarter.from.slice(0, 4)} (${name(quarter.from.slice(0, 7))} – ${name(quarter.to.slice(0, 7))})` : "Quarter to date",
    actualLabel: rangeLabel ? `Actual (${rangeLabel})` : undefined,
    quarterName: quarterNumber ? `Q${quarterNumber}` : "Quarter",
    monthLabels,
    footnote: quarter
      ? `${partialNote}Pace = actual ÷ (quarter target × days elapsed ÷ ${quarter.daysInQuarter}). ${rangeLabel ? `Actuals cover ${rangeLabel}, not the whole quarter; months outside it show —.` : "The quarter actual is the sum of its months."} Indicators the programme cannot report yet show the reason instead of a zero.`
      : undefined,
    quarterAchievement: QUARTER_ROWS.map((row) => ({ ...row, pctOfTarget: null })),
    expectedTodayPct: quarter ? quarter.daysElapsed / quarter.daysInQuarter * 100 : null,
    daysElapsed: quarter?.daysElapsed ?? null, daysInQuarter: quarter?.daysInQuarter ?? 92,
    monthlyVolumes: volumeMonths.map((key) => ({ month: label(key), screened: at("1.0", key), cxr: at("1.1", key), presumptive: at("1.2", key) })),
    monthlyCases: caseMonths.map((key) => ({ month: label(key), detected: at("2.0", key), treated: at("3.3", key), drTb: at("4.1", key) })),
    indicatorsOnPace: null, indicatorsWithTarget: null,
    sections: FCSDS_SECTIONS.map((section) => ({
      title: section.title,
      indicators: section.indicators.map((definition) => {
        const indicator = byCode(definition.id);
        return {
          ...definition,
          // These prototype warnings describe assumed calculations, which API mode never performs.
          defect: ["3.1", "3.2"].includes(definition.id) ? undefined : definition.defect,
          note: indicator?.partial ? indicator.note : definition.note,
          // Pace compares an actual with the quarter target, so it may only be computed when `quarterSoFar` is true.
          target: null, actual: indicator?.value ?? null, pacePct: null, months: series(definition.id),
          splits: splitsFor(definition.id, definition.disagg.includes("Community")),
          unavailableReason: indicator?.reason ?? (indicator?.available ? "Quarterly target not supplied by API" : definition.unavailableReason ?? "Not available from the API"),
        };
      }),
    })),
  };
}
