import { OUTCOME_CHANGE_KEYS, OUTCOME_KEYS, TB_FOUND_KEYS, type OutcomesResponse } from "@/types/live";
import type { MatrixRow } from "@/types/matrix";
import type {
  AnalysisData, BreakdownData, CoverageData, FollowupAgeing, FollowupCounts, FollowupData, FollowupDistrict, FollowupPerson, FollowupTeam,
  HouseholdsData, IndicatorEnumerated, IndicatorsData, RegistrationsData, ScreenedMatrixData, UnscreenedData, WeeklyData,
} from "../contracts/dashboard";
import { calendarDate, count, identifier, list, optionalCount, optionalText, percentage, record, reportingPeriod, text } from "./validation";

const ratio = (n: number, d: number) => d > 0 ? n / d * 100 : null;

/** Optional extras must never break the Overview: anything invalid or absent becomes null. */
const optionalNumber = (value: unknown) => typeof value === "number" && Number.isFinite(value) ? value : null;
const optionalGroup = <K extends string>(keys: readonly K[], value: unknown, read: (v: unknown) => number | null) => {
  const group = value !== null && typeof value === "object" ? value as Record<string, unknown> : {};
  return Object.fromEntries(keys.map((key) => [key, read(group[key])])) as Record<K, number | null>;
};

export function parseOutcomes(raw: unknown): OutcomesResponse {
  const data = record(raw, "outcomes");
  return {
    ...Object.fromEntries(OUTCOME_KEYS.map((key) => [key, count(data[key], key)])),
    sputumCollected: optionalCount(data.sputumCollected),
    households: optionalCount(data.households),
    symptomatic: optionalCount(data.symptomatic),
    abnormalCxr: optionalCount(data.abnormalCxr),
    change: optionalGroup(OUTCOME_CHANGE_KEYS, data.change, optionalNumber),
    tbFound: optionalGroup(TB_FOUND_KEYS, data.tbFound, optionalCount),
  } as unknown as OutcomesResponse;
}

/** Monthly counts keyed `YYYY-MM`; anything else (such as an "unknown" month) is ignored. */
function indicatorMonths(value: unknown): Record<string, number> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const months = Object.entries(value as Record<string, unknown>).flatMap(([key, n]) => /^\d{4}-\d{2}$/.test(key) && optionalCount(n) !== null ? [[key, n as number] as const] : []);
  return months.length ? Object.fromEntries(months) : null;
}

/** `{ M: { enumerated: 10, ... }, F: ... }` reduced to the registered counts; groups without a count are left out. */
function enumeratedGroups(value: unknown): Record<string, number> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value as Record<string, unknown>).flatMap(([key, group]) => {
    const n = group && typeof group === "object" ? optionalCount((group as Record<string, unknown>).enumerated) : null;
    return n === null ? [] : [[key, n] as const];
  }));
}

function registered(value: unknown): IndicatorEnumerated | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const data = value as Record<string, unknown>;
  const monthly = enumeratedGroups(data.monthly);
  const result = { total: optionalCount(data.enumerated), bySex: enumeratedGroups(data.bySex), byAge: enumeratedGroups(data.byAge), monthly };
  return result.total === null && !Object.keys(result.bySex).length && !Object.keys(result.byAge).length && !Object.keys(monthly).length ? null : result;
}

export function parseIndicators(raw: unknown): IndicatorsData {
  const data = record(raw, "indicators");
  const period = reportingPeriod(data.period);
  const codes = new Set<string>();
  const indicators = list(data.indicators, "indicators").map((value) => {
    const row = record(value, "indicator");
    const code = text(row.code, "indicator.code").replace(/\.$/, "");
    if (codes.has(code) || typeof row.available !== "boolean") throw new Error("Invalid API response: indicators need unique codes and availability.");
    codes.add(code);
    const monthly = indicatorMonths(row.monthly);
    const breakdown = Array.isArray(row.breakdown) ? row.breakdown.flatMap((part) => {
      const item = part && typeof part === "object" ? part as Record<string, unknown> : {};
      const value = optionalCount(item.value);
      const partMonthly = indicatorMonths(item.monthly);
      return typeof item.code === "string" && typeof item.group === "string" && value !== null
        ? [{ code: item.code, group: item.group, value, ...(partMonthly ? { monthly: partMonthly } : {}),
          ...(optionalCount(item.enumerated) !== null ? { enumerated: optionalCount(item.enumerated)! } : {}) }] : [];
    }) : null;
    return {
      code, name: text(row.name, "indicator.name"), available: row.available,
      value: row.available ? count(row.value, `indicator ${code}`) : null,
      reason: optionalText(row.reason) ?? optionalText(row.unavailableReason) ?? (row.available ? null : optionalText(row.note)),
      ...(row.partial === true && optionalText(row.note) ? { partial: true, note: optionalText(row.note)! } : {}),
      ...(breakdown?.length ? { breakdown } : {}), ...(monthly ? { monthly } : {}),
    };
  });
  const quarter = data.quarter && typeof data.quarter === "object" ? data.quarter as Record<string, unknown> : null;
  const quarterFrom = optionalText(quarter?.from), quarterTo = optionalText(quarter?.to);
  const daysElapsed = optionalCount(quarter?.daysElapsed), daysInQuarter = optionalCount(quarter?.daysInQuarter);
  const enumerated = registered(data.enumerated);
  const sputumCollectedMonthly = indicatorMonths(data.sputumCollectedMonthly);
  return {
    indicators, people: count(data.people, "people"), reportingAsOf: optionalText(data.reportingAsOf),
    period, ...(enumerated ? { enumerated } : {}), ...(sputumCollectedMonthly ? { sputumCollectedMonthly } : {}),
    ...(quarterFrom && quarterTo && daysElapsed !== null && daysInQuarter ? { quarter: { from: quarterFrom, to: quarterTo, daysElapsed, daysInQuarter } } : {}),
  };
}

export function parseMatrix(raw: unknown): ScreenedMatrixData {
  const data = record(raw, "matrix");
  const ids = new Set<string>();
  const parsed = list(data.matrix, "matrix").map((value) => {
    const row = record(value, "matrix row");
    const id = text(row.k, "matrix.k");
    // The Total row legitimately has no group (`grp: null`); it is recognised by its id below.
    const group = (optionalText(row.grp) ?? "").toLowerCase();
    if (ids.has(id)) throw new Error("Invalid API response: duplicate matrix row ID.");
    ids.add(id);
    const category: MatrixRow["group"] = row.sub === true || id === "PW" ? "overlap"
      : group.includes("total") || /^(total|all)$/i.test(id) ? "total"
      : group.includes("sex") ? "sex" : group.includes("age") ? "age"
      : (() => { throw new Error("Invalid API response: unknown matrix group."); })();
    return {
      id, label: text(row.l, "matrix.l"), group: category,
      // `sym` (symptom screening done) is what the column says; `scr` also counts visits with no screening answer.
      screened: count(row.sym ?? row.scr, "sym"), screenedPct: percentage(row.symPct ?? null, "symPct"),
      cxrDone: count(row.cxr, "cxr"), truenatDone: count(row.tn, "tn"),
      cxrEligible: count(row.cxrEligible, "cxrEligible"), tnEligible: count(row.tnEligible, "tnEligible"),
      cxrPct: percentage(row.cxrPct, "cxrPct"), truenatPct: percentage(row.tnPct, "tnPct"),
      excludedFromTotal: category === "overlap" || undefined,
    };
  });
  const totals = parsed.filter((row) => row.group === "total");
  if (totals.length > 1) throw new Error("Invalid API response: matrix has multiple totals.");
  const rows = parsed.filter((row) => row.group !== "total");
  const sex = rows.filter((row) => row.group === "sex");
  if (rows.length && !sex.length && !totals.length) throw new Error("Invalid API response: matrix has no independent total.");
  const sum = (key: "screened" | "cxrDone" | "truenatDone" | "cxrEligible" | "tnEligible") => sex.reduce((n, row) => n + row[key], 0);
  return {
    rows,
    total: totals[0] ?? {
      label: "Total", group: "total", screened: sum("screened"), cxrDone: sum("cxrDone"), truenatDone: sum("truenatDone"),
      cxrPct: ratio(sum("cxrDone"), sum("cxrEligible")), truenatPct: ratio(sum("truenatDone"), sum("tnEligible")),
    },
  };
}

export function parseUnscreened(raw: unknown): UnscreenedData {
  const data = record(raw, "unscreened");
  return {
    enumerated: count(data.enumerated, "enumerated"), reached: count(data.reached, "reached"), total: count(data.total, "total"),
    male: count(data.male, "male"), female: count(data.female, "female"), trans: count(data.trans, "trans"),
    unknown: count(data.unknown, "unknown"), noId: count(data.noId, "noId"), pregnant: count(data.pregnant, "pregnant"), children15: count(data.children15, "children15"),
    reasons: list(data.reasons, "reasons").map((value) => {
      const row = record(value, "reason");
      // Nonempty reasons are not present in the report; accept explicit named counts only.
      return { label: text(row.label ?? row.reason ?? row.l, "reason.label"), count: count(row.count ?? row.n, "reason.count") };
    }),
    note: optionalText(data.note),
  };
}

export function parseRegistrations(raw: unknown): RegistrationsData {
  const data = record(raw, "registrations");
  return {
    total: count(data.total, "total"), screened: count(data.screened, "screened"), pending: count(data.pending, "pending"),
    days: count(data.days, "days"), latest: optionalText(data.latest), districts: count(data.districts, "districts"), teams: count(data.teams, "teams"),
    rows: list(data.rows, "registration rows").map((row) => record(row, "registration row")),
  };
}
export function parseHouseholds(raw: unknown): HouseholdsData {
  const data = record(raw, "households");
  return {
    total: count(data.total, "total"), days: count(data.days, "days"), latest: optionalText(data.latest),
    villages: count(data.villages, "villages"), teams: count(data.teams, "teams"),
    rows: list(data.rows, "household rows").map((row) => record(row, "household row")),
  };
}
export function parseCoverage(raw: unknown): CoverageData {
  const data = record(raw, "coverage");
  return { registrations: parseRegistrations(data.registrations), households: parseHouseholds(data.households) };
}
export function parseWeekly(raw: unknown): WeeklyData {
  const data = record(raw, "weekly");
  const dates = new Set<string>();
  const weekly = list(data.weekly, "weekly").map((value) => {
    const row = record(value, "weekly point");
    // `date` and `screened` are the current names; `d` and `main` are the older ones the API still sends.
    const date = calendarDate(row.date ?? row.d, "weekly.date");
    if (!date || dates.has(date)) {
      throw new Error("Invalid API response: weekly dates must be valid and unique.");
    }
    dates.add(date);
    return {
      date, screened: count(row.screened ?? row.main, "weekly.screened"),
      cxr: optionalCount(row.cxr), presumptive: optionalCount(row.presumptive),
      tbDetected: optionalCount(row.tbDetected), treated: optionalCount(row.treated),
    };
  }).sort((a, b) => a.date.localeCompare(b.date));
  // Backend SVG is deliberately ignored; the existing chart renders structured data.
  return { weekly };
}
export function parseAnalysis(raw: unknown): AnalysisData {
  const data = record(raw, "analysis");
  const ids = new Set<string>();
  return {
    pies: list(data.pies, "pies").map((value) => {
      const row = record(value, "pie");
      const id = text(row.id, "pie.id");
      if (ids.has(id)) throw new Error("Invalid API response: duplicate analysis pie ID.");
      ids.add(id);
      return {
        id, title: text(row.title, "pie.title"), sub: optionalText(row.sub),
        slices: list(row.slices, "pie.slices").map((value) => {
          const slice = record(value, "slice");
          return { label: text(slice.l, "slice.l"), count: count(slice.n, "slice.n"), tone: optionalText(slice.tone) };
        }),
      };
    }),
  };
}

export function parseBreakdown(raw: unknown): BreakdownData {
  const data = record(raw, "breakdown");
  const ids = new Set<string>();
  const rows = list(data.rows, "breakdown.rows").map((value) => {
    const row = record(value, "breakdown row");
    const id = identifier(row.id, "breakdown.id");
    if (!id) throw new Error("Invalid API response: breakdown row needs an ID.");
    if (ids.has(id)) throw new Error("Invalid API response: duplicate breakdown row ID.");
    ids.add(id);
    return {
      // A few villages have no name; the ID still identifies them, so the row is kept instead of failing the screen.
      id, name: optionalText(row.name)?.trim() || id,
      screened: count(row.screened, "screened"), enumerated: count(row.enumerated, "enumerated"),
      presumptive: count(row.presumptive, "presumptive"), detected: count(row.detected, "detected"), treated: count(row.treated, "treated"),
      coverage: percentage(row.coverage, "coverage"), yieldPerLakh: percentage(row.yieldPerLakh, "yieldPerLakh"),
      cxr: optionalCount(row.cxrDone ?? row.cxr), abnormalCxr: optionalCount(row.abnormalCxr),
      sputum: optionalCount(row.sputum), truenat: optionalCount(row.naatTested ?? row.truenat),
      parentId: identifier(row.parentId, "breakdown.parentId"), parentName: optionalText(row.parentName),
      mopUpRequired: typeof row.mopUpRequired === "boolean" ? row.mopUpRequired : null,
    };
  });
  const totals = data.totals && typeof data.totals === "object" && !Array.isArray(data.totals) ? data.totals as Record<string, unknown> : null;
  const enumerated = optionalCount(totals?.enumerated), screened = optionalCount(totals?.screened);
  return {
    level: optionalText(data.level) ?? "", rows,
    totals: enumerated !== null && screened !== null
      ? { areas: optionalCount(totals?.areas), enumerated, screened, coverage: optionalNumber(totals?.coverage) } : null,
    mopUpThreshold: optionalCount(data.mopUpThreshold),
  };
}

const FOLLOWUP_QUEUES = ["noSputum", "noCxr", "noNaat", "noDrtbTx", "noTx"] as const;

/** Rows that are incomplete are dropped, never guessed: a missing optional extra must not break the page. */
function followupPeople(value: unknown): FollowupPerson[] | null {
  if (!Array.isArray(value)) return null;
  return value.flatMap((entry) => {
    const item = entry && typeof entry === "object" ? entry as Record<string, unknown> : {};
    const id = typeof item.beneficiaryId === "string" || typeof item.beneficiaryId === "number" ? String(item.beneficiaryId) : "";
    const waitingDays = optionalCount(item.waitingDays);
    if (!id || typeof item.name !== "string" || typeof item.since !== "string" || !/^\d{4}-\d{2}-\d{2}/.test(item.since) || waitingDays === null) return [];
    const sex = item.sex === "M" || item.sex === "Male" ? "M" : item.sex === "F" || item.sex === "Female" ? "F" : null;
    return [{
      id, name: item.name, age: optionalCount(item.age), sex, since: item.since.slice(0, 10), waitingDays,
      village: optionalText(item.village) ?? "—", team: optionalText(item.team) ?? "—", detail: optionalText(item.detail) ?? "—",
    }];
  });
}

/**
 * Waiting-time bands in the API's own order and names. All of them must be whole counts: a partial
 * histogram would understate the wait, so it is dropped rather than shown.
 */
function followupAgeing(value: unknown, buckets: string[]): FollowupAgeing[] | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const bands = value as Record<string, unknown>;
  const names = buckets.length ? buckets : Object.keys(bands);
  const parsed = names.map((label) => ({ label, count: optionalCount(bands[label]) }));
  return parsed.length && parsed.every((band) => band.count !== null) ? parsed as FollowupAgeing[] : null;
}

/**
 * Areas with an ID; null when the key is absent, which is how the API says it did not split the lists.
 * People with no area recorded arrive without a name, and are kept under `missingName`: leaving them out would understate the work.
 */
function followupAreas<T extends { id: string; name: string; counts: FollowupCounts; total: number | null }>(
  value: unknown, idKey: string, nameKey: string, missingName: string,
): T[] | null {
  if (!Array.isArray(value)) return null;
  return value.flatMap((entry) => {
    const item = entry && typeof entry === "object" ? entry as Record<string, unknown> : {};
    const id = identifier(item[idKey], `follow-up ${idKey}`), name = optionalText(item[nameKey])?.trim() || missingName;
    if (!id) return [];
    const counts = Object.fromEntries(FOLLOWUP_QUEUES.map((queue) => [queue, optionalCount(item[queue])])) as FollowupCounts;
    return [{ id, name, counts, total: optionalCount(item.total) } as T];
  });
}

export function parseFollowup(raw: unknown): FollowupData {
  const data = record(raw, "followup");
  const keys = new Set<string>();
  const buckets = Array.isArray(data.ageingBuckets) ? data.ageingBuckets.filter((name): name is string => typeof name === "string") : [];
  return {
    reportingAsOf: optionalText(data.reportingAsOf),
    byDistrict: followupAreas<FollowupDistrict>(data.byDistrict, "districtId", "districtName", "District not recorded"),
    teamBacklog: followupAreas<FollowupTeam>(data.teamBacklog, "teamId", "teamName", "Team not recorded"),
    lists: list(data.lists, "follow-up lists").map((value) => {
      const row = record(value, "follow-up list");
      const key = text(row.key, "follow-up list.key");
      if (keys.has(key)) throw new Error("Invalid API response: follow-up lists need unique keys.");
      keys.add(key);
      return {
        key, label: text(row.label, "follow-up list.label"), count: count(row.count, `follow-up ${key}`),
        rule: optionalText(row.rule), listOutcome: optionalText(row.listOutcome),
        over14Days: optionalCount(row.over14Days),
        ageing: followupAgeing(row.ageing, buckets),
        rows: followupPeople(row.rows),
      };
    }),
  };
}
