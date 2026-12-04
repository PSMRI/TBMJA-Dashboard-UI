import { selectVillages, reachCounts, dataAsOf, isActiveVillage } from "./select";
import type { VillageRecord, Outcomes } from "./villages";
import type { Filters } from "@/types/filters";
import type { Scope } from "@/types/session";
import type { FunnelStage, OverviewData, StatusBand } from "@/types/overview";
import { formatIndianNumber } from "@/lib/utils/format";
import { STATES, DISTRICTS, BLOCKS, GEO_BY_ID } from "./geography";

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
  const reach = [
    { label: "States", ...counts.states },
    { label: "Districts", ...counts.districts },
    { label: "TB units", ...counts.blocks },
    { label: "PHIs", ...counts.phis },
    { label: "Villages", ...counts.villages },
    { label: "Camp teams", ...counts.teams },
  ];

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
      { id: "screened", label: "Screened for TB", value: screened, changePct: 12.4,
        subText: `${coverage.toFixed(1)}% of ${formatIndianNumber(enumerated)} enumerated`,
        icon: "◉", color: "var(--series-1)", href: "/beneficiaries",
        trend: weekShares.map((w) => Math.round(screened * w)) },
      { id: "cxr", label: "Chest X-ray done", value: cxrDone, changePct: 9.1,
        subText: `${cxrCoverage.toFixed(1)}% of screened`,
        icon: "▣", color: "var(--series-3)", href: "/beneficiaries?filter=cxr",
        trend: weekShares.map((w) => Math.round(cxrDone * w)) },
      { id: "presumptive", label: "Presumptive TB", value: presumptive, changePct: 6.8,
        subText: `${formatIndianNumber(sputumCollected)} sputum collected`,
        icon: "◑", color: "var(--series-2)", href: "/beneficiaries?filter=presumptive",
        trend: weekShares.map((w) => Math.round(presumptive * w)) },
      { id: "detected", label: "TB diagnosed", value: detected, changePct: -2.1,
        subText: `NNS ${formatIndianNumber(nns)} · ${positivity.toFixed(1)}% positivity`,
        icon: "✚", color: "var(--bad)", href: "/beneficiaries?filter=tb-detected",
        trend: detShares.map((w) => Math.round(detected * w)) },
      { id: "treatment", label: "Started treatment", value: treated, changePct: 3.5,
        subText: `${initiation.toFixed(1)}% of diagnosed`,
        icon: "✓", color: "var(--ok)", href: "/needs-action",
        trend: detShares.map((w) => Math.round(treated * w)) },
    ],

    actionTiles: [
      { id: "not-conducted", label: "Camps not conducted", subLabel: "Reason recorded against each",
        count: notConducted, severity: "red" },
      { id: "ongoing", label: "Camps ongoing now", subLabel: "Teams in the field today",
        count: ongoing, severity: "amber" },
      { id: "mop-up", label: "Villages needing mop-up", subLabel: "Closed below 85% coverage",
        count: mopUp, severity: "amber" },
      { id: "conducted", label: "Camps conducted", subLabel: "Completed this cycle",
        count: conducted, severity: "amber" },
    ],

    cascadeFunnel,

    benchmarks: [
      { id: "coverage", label: "Screening coverage", value: coverage, benchmark: 90, unit: "%",
        status: band(coverage, 90), aimLabel: "aim ≥90%" },
      { id: "cxr", label: "CXR coverage", value: cxrCoverage, benchmark: 90, unit: "%",
        status: band(cxrCoverage, 90), aimLabel: "aim ≥90%" },
      { id: "truenat", label: "Truenat completion", value: truenatCompletion, benchmark: 95, unit: "%",
        status: band(truenatCompletion, 95), aimLabel: "≥95% tested" },
      { id: "positivity", label: "Truenat positivity", value: positivity, benchmark: 5, unit: "%",
        status: "blue", aimLabel: "≥5% · scale 0–10%", scaleMax: 10 },
      { id: "initiation", label: "Treatment initiation", value: initiation, benchmark: 95, unit: "%",
        status: band(initiation, 95), aimLabel: "≥95%" },
      { id: "camps", label: "Camps conducted", value: rate(conducted, rows.length || 1), benchmark: 90,
        unit: "%", status: band(rate(conducted, rows.length || 1), 90), aimLabel: "of planned villages" },
    ],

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

    howTbWasFound: [
      { label: "Bacteriologically confirmed", value: Math.round(detected * 0.73), color: "var(--series-1)" },
      { label: "Rifampicin resistant (DR-TB)", value: Math.round(detected * 0.04), color: "var(--bad)" },
      { label: "Clinically diagnosed", value: detected - Math.round(detected * 0.73) - Math.round(detected * 0.04), color: "var(--series-4)" },
    ],
    presumptiveRoute: [
      { label: "Symptomatic", value: Math.round(presumptive * 0.53), color: "var(--series-2)" },
      { label: "CXR abnormality only", value: presumptive - Math.round(presumptive * 0.53), color: "var(--series-4)" },
    ],

    breakdownLevel: level,
    breakdownLevelLower: level === "PHI" || level === "TB unit" ? level : level.toLowerCase(),
    breakdown,

    paceVsTarget: [
      { id: "1.0", indicator: "screened for TB", actual: screened,
        target: Math.round(enumerated * 0.9), expectedToday: 61 },
      { id: "1.1", indicator: "screened with CXR", actual: cxrDone,
        target: Math.round(screened * 0.9), expectedToday: 61 },
      { id: "1.2", indicator: "with presumptive TB", actual: presumptive,
        target: Math.round(screened * 0.1), expectedToday: 61 },
      { id: "2.0", indicator: "diagnosed with TB", actual: detected,
        target: Math.round(screened / 650), expectedToday: 61 },
    ],

    performanceLevel: level,
    performance,
  };
}

export { selectVillages, geographyOptions } from "./select";
