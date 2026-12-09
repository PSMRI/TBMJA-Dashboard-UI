import * as view from "@/lib/programme/overviewPresentation";
import { selectVillages, reachCounts, dataAsOf } from "./select";
import type { VillageRecord, Outcomes } from "./villages";
import type { Filters } from "@/types/filters";
import type { Scope } from "@/types/session";
import type { FunnelStage, OverviewData, StatusBand } from "@/types/overview";
import { formatIndianNumber } from "@/lib/utils/format";
import { GEO_BY_ID } from "./geography";

function rate(n: number, d: number): number {
  return d > 0 ? (n / d) * 100 : 0;
}

/** Volume multiplier for the selected period; the cycle is the full dataset. */
const PERIOD_FACTOR: Record<string, number> = {
  "Last 7 days": 0.16,
  "This month": 0.42,
  "This cycle": 1,
  "Since launch": 1,
  Custom: 0.6,
};

function sumOutcomes(list: Outcomes[]): Outcomes {
  return list.reduce(
    (t, o) => ({
      screened: t.screened + o.screened,
      cxrDone: t.cxrDone + o.cxrDone,
      truenatDone: t.truenatDone + o.truenatDone,
    }),
    { screened: 0, cxrDone: 0, truenatDone: 0 }
  );
}

export function totalsFor(rows: VillageRecord[]) {
  const sex = sumOutcomes(rows.flatMap((v) => [v.bySex.Male, v.bySex.Female, v.bySex.Transgender]));
  return {
    enumerated: rows.reduce((t, v) => t + v.enumeratedPopulation, 0),
    estimated: rows.reduce((t, v) => t + v.estimatedPopulation, 0),
    households: rows.reduce((t, v) => t + v.households, 0),
    screened: sex.screened,
    cxrDone: sex.cxrDone,
    truenatDone: sex.truenatDone,
    campDays: rows.reduce((t, v) => t + v.actualCampDays, 0),
  };
}

export function deriveOverview(filters: Filters, scope: Scope): OverviewData {
  const rows = selectVillages(filters, scope);
  const factor = PERIOD_FACTOR[filters.period] ?? 1;
  const scaled = (v: number) => Math.round(v * factor);

  const t = totalsFor(rows);
  const enumerated = scaled(t.enumerated);
  const screened = scaled(t.screened);
  const cxrDone = scaled(t.cxrDone);
  const truenatDone = scaled(t.truenatDone);

  // Presumptive and downstream stages follow the programme's own ratios.
  const presumptive = Math.round(screened * 0.094);
  const sputumCollected = Math.round(presumptive * 0.939);
  const detected = Math.round(truenatDone * 0.045) + Math.round(presumptive * 0.012);
  const treated = Math.round(detected * 0.869);

  const coverage = rate(screened, enumerated);
  const cxrCoverage = rate(cxrDone, screened);
  const truenatCompletion = rate(truenatDone, presumptive);
  const positivity = rate(detected, truenatDone);
  const initiation = rate(treated, detected);
  const nns = detected > 0 ? Math.round(screened / detected) : 0;

  const counts = reachCounts(rows);
  const asOf = dataAsOf(rows);

  const widthFor = (c: number) => (enumerated > 0 ? Math.max((c / enumerated) * 100, 18) : 18);
  const band = (v: number, aim: number): StatusBand =>
    v >= aim ? "green" : v >= aim * 0.85 ? "amber" : "red";

  const cascadeFunnel: FunnelStage[] = [
    { stage: "Enumerated", count: enumerated, widthPct: 100, tone: "blue" },
    { stage: "Screened for TB", count: screened, widthPct: widthFor(screened),
      rateLabel: `${coverage.toFixed(1)}% coverage`, tone: "warn" },
    { stage: "Chest X-ray done", count: cxrDone, widthPct: widthFor(cxrDone),
      rateLabel: `${cxrCoverage.toFixed(1)}% of screened`, tone: "ok" },
    { stage: "Presumptive TB", count: presumptive, widthPct: widthFor(presumptive),
      rateLabel: `${rate(presumptive, screened).toFixed(1)}% of screened`, tone: "ok" },
    { stage: "Sputum collected", count: sputumCollected, widthPct: widthFor(sputumCollected),
      rateLabel: `${rate(sputumCollected, presumptive).toFixed(1)}% of presumptive`, rateMuted: true,
      lossLabel: `−${formatIndianNumber(Math.max(presumptive - sputumCollected, 0))} no sputum`, tone: "blue" },
    { stage: "Truenat tested", count: truenatDone, widthPct: widthFor(truenatDone),
      rateLabel: `${truenatCompletion.toFixed(1)}% completion`, tone: "ok" },
    { stage: "TB diagnosed", count: detected, widthPct: widthFor(detected),
      rateLabel: `${positivity.toFixed(1)}% positivity`, tone: "warn" },
    { stage: "Started treatment", count: treated, widthPct: widthFor(treated),
      rateLabel: `${initiation.toFixed(1)}% initiated`,
      lossLabel: `−${formatIndianNumber(Math.max(detected - treated, 0))} not on treatment`, tone: "warn" },
  ];

  const weekShares = [0.107, 0.119, 0.125, 0.121, 0.131, 0.146, 0.139];
  const detShares = [0.114, 0.129, 0.107, 0.138, 0.149, 0.165, 0.198];

  // DB-06: counts split Active / Inactive.
  const reach: OverviewData["reach"] = view.reach.map((row) => ({
    ...row, ...counts[({ state: "states", district: "districts", tu: "blocks", facility: "phis", village: "villages", team: "teams" } as const)[row.level]],
  }));

  // Breakdown drills a level as the filters narrow.
  const groupKey = (v: VillageRecord) =>
    rows.every((r) => r.state === rows[0]?.state)
      ? rows.every((r) => r.district === rows[0]?.district)
        ? rows.every((r) => r.block === rows[0]?.block) ? v.phi! : v.block!
        : v.district!
      : v.state!;
  const level =
    rows.every((r) => r.state === rows[0]?.state)
      ? rows.every((r) => r.district === rows[0]?.district)
        ? rows.every((r) => r.block === rows[0]?.block) ? "PHI" : "TB unit"
        : "District"
      : "State";

  const grouped = new Map<string, VillageRecord[]>();
  for (const v of rows) {
    const k = groupKey(v);
    grouped.set(k, [...(grouped.get(k) ?? []), v]);
  }

  const breakdown = [...grouped.entries()]
    .map(([id, vs]) => {
      const g = totalsFor(vs);
      return {
        name: GEO_BY_ID[id]?.name ?? id,
        coverage: rate(g.screened, g.enumerated),
        yieldPerLakh: g.screened > 0 ? Math.round((Math.round(g.truenatDone * 0.045) * 100000) / g.screened) : 0,
        screened: g.screened,
      };
    })
    .sort((a, b) => b.coverage - a.coverage);

  const performance = [...grouped.entries()].map(([id, vs]) => {
    const g = totalsFor(vs);
    const p = Math.round(g.screened * 0.094);
    const d = Math.round(g.truenatDone * 0.045) + Math.round(p * 0.012);
    return {
      name: GEO_BY_ID[id]?.name ?? id,
      screened: scaled(g.screened),
      presumptive: scaled(p),
      detected: scaled(d),
      treated: scaled(Math.round(d * 0.869)),
      coverage: rate(g.screened, g.enumerated),
    };
  });

  const conducted = rows.filter((v) => v.status === "Conducted").length;
  const ongoing = rows.filter((v) => v.status === "Ongoing").length;
  const notConducted = rows.filter((v) => v.status === "Not conducted").length;
  const mopUp = rows.filter((v) => v.mopUpRequired).length;

  return {
    reach,
    dataAsOf: asOf.label,
    staleTeams: asOf.staleTeams,

    // DB-08: every card drills to the list behind the number.
    kpis: [
      { ...view.kpis[0], value: screened, changePct: 12.4,
        subText: `${coverage.toFixed(1)}% of ${formatIndianNumber(enumerated)} enumerated`,
        trend: weekShares.map((w) => Math.round(screened * w)) },
      { ...view.kpis[1], value: cxrDone, changePct: 9.1,
        subText: `${cxrCoverage.toFixed(1)}% of screened`,
        trend: weekShares.map((w) => Math.round(cxrDone * w)) },
      { ...view.kpis[2], value: presumptive, changePct: 6.8,
        subText: `${formatIndianNumber(sputumCollected)} sputum collected`,
        trend: weekShares.map((w) => Math.round(presumptive * w)) },
      { ...view.kpis[3], value: detected, changePct: -2.1,
        subText: `NNS ${formatIndianNumber(nns)} · ${positivity.toFixed(1)}% positivity`,
        trend: detShares.map((w) => Math.round(detected * w)) },
      { ...view.kpis[4], value: treated, changePct: 3.5,
        subText: `${initiation.toFixed(1)}% of diagnosed`,
        trend: detShares.map((w) => Math.round(treated * w)) },
    ],

    actionTiles: view.actionTiles.map((row) => ({
      ...row, count: ({ "not-conducted": notConducted, ongoing, "mop-up": mopUp, conducted })[row.id],
    })),

    cascadeFunnel,

    benchmarks: view.benchmarks.map((row) => {
      const value = ({ coverage, cxr: cxrCoverage, truenat: truenatCompletion, positivity, initiation, camps: rate(conducted, rows.length || 1) })[row.id];
      return { ...row, value, status: row.id === "positivity" ? "blue" : band(value, row.benchmark) };
    }),

    weekly: weekShares.map((w, i) => ({
      week: `Wk ${i + 1}`,
      screened: Math.round(screened * w),
      cxr: Math.round(cxrDone * w),
      presumptive: Math.round(presumptive * w),
    })),
    weeklyCases: detShares.map((w, i) => ({
      week: `Wk ${i + 1}`,
      detected: Math.round(detected * w),
      treated: Math.round(treated * w),
    })),

    detectedTotal: detected,
    presumptiveTotal: presumptive,

    howTbWasFound: view.howTbWasFound.map((row, index) => ({
      ...row, value: [Math.round(detected * 0.73), Math.round(detected * 0.04), detected - Math.round(detected * 0.73) - Math.round(detected * 0.04)][index],
    })),
    presumptiveRoute: view.presumptiveRoute.map((row, index) => ({
      ...row, value: index === 0 ? Math.round(presumptive * 0.53) : presumptive - Math.round(presumptive * 0.53),
    })),

    breakdownLevel: level,
    breakdownLevelLower: level === "PHI" || level === "TB unit" ? level : level.toLowerCase(),
    breakdown,

    paceVsTarget: view.paceVsTarget.map((row, index) => ({
      ...row, actual: [screened, cxrDone, presumptive, detected][index],
      target: [Math.round(enumerated * 0.9), Math.round(screened * 0.9), Math.round(screened * 0.1), Math.round(screened / 650)][index],
      expectedToday: 61,
    })),

    performanceLevel: level,
    performance,
  };
}

export { selectVillages, geographyOptions } from "./select";
