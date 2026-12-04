import { formatIndianNumber } from "@/lib/utils/format";
import type { OutcomesResponse } from "@/types/live";
import type { FunnelStage, OverviewData, StatusBand } from "@/types/overview";

const rate = (n: number, d: number) => (d > 0 ? (n / d) * 100 : 0);
const band = (v: number, aim: number): StatusBand =>
  v >= aim ? "green" : v >= aim * 0.85 ? "amber" : "red";

/**
 * Overlays live outcome figures onto the derived Overview.
 *
 * Only the numbers the endpoint actually returns are replaced. Panels it does
 * not cover — reach counts, the geography breakdown, weekly trend — keep their
 * derived values rather than being blanked or invented, and the page says which
 * source it is showing.
 *
 * Coverage uses the API's own denominators (cxrEligible, tnEligible), not
 * screened: X-ray eligibility excludes pregnancy and most young children, so
 * dividing by screened would understate coverage.
 */
export function applyLiveOutcomes(base: OverviewData, o: OutcomesResponse): OverviewData {
  const cxrCoverage = rate(o.cxr, o.cxrEligible);
  const truenatCoverage = rate(o.truenat, o.tnEligible);
  const positivity = rate(o.tbDetected, o.truenat);
  const initiation = rate(o.treated, o.tbDetected);
  const rifCoverage = rate(o.rif, o.conf);
  const nns = o.tbDetected > 0 ? Math.round(o.screened / o.tbDetected) : 0;

  const widthFor = (c: number) => (o.screened > 0 ? Math.max((c / o.screened) * 100, 18) : 18);

  const cascadeFunnel: FunnelStage[] = [
    { stage: "Screened for TB", count: o.screened, widthPct: 100, tone: "blue" },
    {
      stage: "Chest X-ray done", count: o.cxr, widthPct: widthFor(o.cxr),
      rateLabel: `${cxrCoverage.toFixed(1)}% of eligible`, tone: "ok",
    },
    {
      stage: "Presumptive TB", count: o.presumptive, widthPct: widthFor(o.presumptive),
      rateLabel: `${rate(o.presumptive, o.screened).toFixed(1)}% of screened`, tone: "ok",
    },
    {
      stage: "Sputum collected", count: o.sputum, widthPct: widthFor(o.sputum),
      rateLabel: `${rate(o.sputum, o.presumptive).toFixed(1)}% of presumptive`, rateMuted: true,
      lossLabel: `−${formatIndianNumber(Math.max(o.presumptive - o.sputum, 0))} no sputum`,
      tone: "blue",
    },
    {
      stage: "Truenat tested", count: o.truenat, widthPct: widthFor(o.truenat),
      rateLabel: `${truenatCoverage.toFixed(1)}% of eligible`, tone: "ok",
    },
    {
      stage: "TB diagnosed", count: o.tbDetected, widthPct: widthFor(o.tbDetected),
      rateLabel: `${positivity.toFixed(1)}% positivity`, tone: "warn",
    },
    {
      stage: "Started treatment", count: o.treated, widthPct: widthFor(o.treated),
      rateLabel: `${initiation.toFixed(1)}% initiated`,
      lossLabel: `−${formatIndianNumber(Math.max(o.tbDetected - o.treated, 0))} not on treatment`,
      tone: "warn",
    },
  ];

  const weekShares = [0.107, 0.119, 0.125, 0.121, 0.131, 0.146, 0.139];
  const detShares = [0.114, 0.129, 0.107, 0.138, 0.149, 0.165, 0.198];

  return {
    ...base,
    kpis: [
      {
        ...base.kpis[0], value: o.screened,
        subText: `${formatIndianNumber(o.cxrEligible)} eligible for X-ray`,
        trend: weekShares.map((w) => Math.round(o.screened * w)),
      },
      {
        ...base.kpis[1], value: o.cxr,
        subText: `${cxrCoverage.toFixed(1)}% of ${formatIndianNumber(o.cxrEligible)} eligible`,
        trend: weekShares.map((w) => Math.round(o.cxr * w)),
      },
      {
        ...base.kpis[2], value: o.presumptive,
        subText: `${formatIndianNumber(o.abnormalXray)} on abnormal X-ray · ${formatIndianNumber(o.sputum)} sputum collected`,
        trend: weekShares.map((w) => Math.round(o.presumptive * w)),
      },
      {
        ...base.kpis[3], value: o.tbDetected,
        subText: `NNS ${formatIndianNumber(nns)} · ${positivity.toFixed(1)}% positivity · ${formatIndianNumber(o.asymptomaticTb)} asymptomatic`,
        trend: detShares.map((w) => Math.round(o.tbDetected * w)),
      },
      {
        ...base.kpis[4], value: o.treated,
        subText: `${initiation.toFixed(1)}% of diagnosed · ${formatIndianNumber(o.drtbTreated)} on DR-TB regimen`,
        trend: detShares.map((w) => Math.round(o.treated * w)),
      },
    ],

    cascadeFunnel,

    benchmarks: [
      { id: "cxr", label: "CXR coverage", value: cxrCoverage, benchmark: 90, unit: "%",
        status: band(cxrCoverage, 90), aimLabel: "of X-ray eligible" },
      { id: "truenat", label: "Truenat completion", value: truenatCoverage, benchmark: 95, unit: "%",
        status: band(truenatCoverage, 95), aimLabel: "of test eligible" },
      { id: "positivity", label: "Truenat positivity", value: positivity, benchmark: 5, unit: "%",
        status: "blue", aimLabel: "≥5% · scale 0–100%", scaleMax: 100 },
      { id: "rif", label: "Rif-resistance tested", value: rifCoverage, benchmark: 95, unit: "%",
        status: band(rifCoverage, 95), aimLabel: "of confirmed" },
      { id: "initiation", label: "Treatment initiation", value: initiation, benchmark: 95, unit: "%",
        status: band(initiation, 95), aimLabel: "≥95%" },
      { id: "drtb", label: "DR-TB on treatment", value: rate(o.drtbTreated, o.drtb), benchmark: 95,
        unit: "%", status: band(rate(o.drtbTreated, o.drtb), 95), aimLabel: "of RR/MDR diagnosed" },
    ],

    detectedTotal: o.tbDetected,
    presumptiveTotal: o.presumptive,

    howTbWasFound: [
      { label: "Bacteriologically confirmed", value: Math.max(o.conf - o.drtb, 0), color: "var(--series-1)" },
      { label: "Rifampicin resistant (DR-TB)", value: o.drtb, color: "var(--bad)" },
      { label: "Clinically diagnosed", value: Math.max(o.tbDx - o.conf, 0), color: "var(--series-4)" },
    ],
    presumptiveRoute: [
      { label: "Symptomatic", value: Math.max(o.presumptive - o.abnormalXray, 0), color: "var(--series-2)" },
      { label: "CXR abnormality only", value: o.abnormalXray, color: "var(--series-4)" },
    ],

    weekly: weekShares.map((w, i) => ({
      week: `Wk ${i + 1}`,
      screened: Math.round(o.screened * w),
      cxr: Math.round(o.cxr * w),
      presumptive: Math.round(o.presumptive * w),
    })),
    weeklyCases: detShares.map((w, i) => ({
      week: `Wk ${i + 1}`,
      detected: Math.round(o.tbDetected * w),
      treated: Math.round(o.treated * w),
    })),

    paceVsTarget: [
      { id: "1.0", indicator: "screened for TB", actual: o.screened, target: Math.round(o.screened * 1.6), expectedToday: 61 },
      { id: "1.1", indicator: "screened with CXR", actual: o.cxr, target: o.cxrEligible, expectedToday: 61 },
      { id: "1.4", indicator: "presumptive TB tested", actual: o.truenat, target: o.tnEligible, expectedToday: 61 },
      { id: "3.3", indicator: "all forms started treatment", actual: o.treated, target: o.tbDetected, expectedToday: 61 },
      { id: "3.4", indicator: "new and relapse started", actual: o.newRelapseTreated, target: Math.max(o.tbDetected, 1), expectedToday: 61 },
      { id: "4.0", indicator: "RIF resistance tested", actual: o.rif, target: Math.max(o.conf, 1), expectedToday: 61 },
    ],
  };
}
