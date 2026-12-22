import { formatIndianNumber as num, formatPercent as pct } from "@/lib/utils/format";
import { benchmarks } from "@/lib/programme/overviewPresentation";
import type { BreakdownData, BreakdownRow } from "@/lib/api/contracts/dashboard";
import { defineQuestion, type Answer, type Band, type Fact, type Question } from "./core";

/**
 * The questions the assistant answers, each from existing APIs only. A value the API leaves out is shown as "—"
 * or said to be unavailable; nothing is filled in. To add a question, add one entry here.
 */

const ratio = (part: number | null | undefined, whole: number | null | undefined) =>
  part != null && whole != null && whole > 0 ? (part / whole) * 100 : null;
/** The same aims and colours the Overview benchmarks use. */
const aim = (id: string) => benchmarks.find((row) => row.id === id)?.benchmark ?? null;
function band(value: number | null, target: number | null): Band | undefined {
  if (value === null || target === null) return undefined;
  return value >= target ? "ok" : value >= target * 0.85 ? "warn" : "bad";
}
const aimFact = (target: number | null): Fact[] => (target === null ? [] : [{ label: "Aim", value: `≥${target}%` }]);
/** The API's change against the previous period, when it sends one. */
const changeOf = (value: number | null | undefined, label: string): Answer["change"] =>
  value == null ? undefined : { value, label };

const OPEN = {
  overview: { href: "/overview", label: "Open Overview" },
  screening: { href: "/screening", label: "Open Screening" },
  villages: { href: "/villages", label: "Open Villages" },
  needsAction: { href: "/needs-action", label: "Open Needs action" },
  cascade: { href: "/cascade", label: "Open Cascade analysis" },
} as const;

type RankedRow = BreakdownRow & { coverage: number };
const levelName = (breakdown: BreakdownData) => breakdown.level ? breakdown.level.toLowerCase() : "area";
const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

/** Areas one level below the filters, by coverage, drawn against the coverage aim. */
function coverageBars(breakdown: BreakdownData, order: "lowest" | "highest", limit: number): { ranked: RankedRow[]; answer: Pick<Answer, "bars" | "badge"> } {
  const target = aim("coverage");
  const withCoverage = breakdown.rows.filter((row): row is RankedRow => row.coverage !== null);
  const ranked = [...withCoverage].sort((a, b) => (order === "lowest" ? a.coverage - b.coverage : b.coverage - a.coverage)).slice(0, limit);
  const level = levelName(breakdown);
  const below = target === null ? null : withCoverage.filter((row) => row.coverage < target).length;
  return {
    ranked,
    answer: {
      bars: ranked.length ? {
        title: `Coverage by ${level}`, target,
        rows: ranked.map((row) => ({ label: row.name, value: row.coverage, detail: `${pct(row.coverage)} (${num(row.screened)})`, band: band(row.coverage, target) })),
      } : undefined,
      badge: below === null || withCoverage.length === 0 ? undefined
        : below > 0 ? { text: `${plural(below, level)} below aim`, band: "warn" } : { text: `Every ${level} meets the aim`, band: "ok" },
    },
  };
}

function coverageRanking(order: "lowest" | "highest") {
  return defineQuestion({
    id: `${order}-coverage-areas`, group: "Areas", needs: ["breakdown"],
    text: `Which areas have the ${order} screening coverage?`,
    followUps: [order === "lowest" ? "highest-coverage-areas" : "lowest-coverage-areas", "mop-up", "define-coverage"],
    answer: ({ breakdown }, { place }) => {
      const { ranked, answer } = coverageBars(breakdown, order, 5);
      return {
        title: `${order === "lowest" ? "Lowest" : "Highest"} screening coverage`,
        text: ranked.length
          ? `Within ${place}, ${ranked[0].name} has the ${order} screening coverage at ${pct(ranked[0].coverage)}.`
          : `The API returned no areas with a coverage figure within ${place}.`,
        ...answer, link: OPEN.cascade,
      };
    },
  });
}

export const QUESTIONS: readonly Question[] = [
  defineQuestion({
    id: "coverage", group: "Screening", text: "How is screening coverage?", needs: ["outcomes", "unscreened", "breakdown"],
    followUps: ["lowest-coverage-areas", "mop-up", "define-coverage"],
    answer: ({ outcomes, unscreened, breakdown }, { place }) => {
      const coverage = ratio(outcomes.screened, unscreened.enumerated);
      return {
        title: "Screening coverage overview",
        text: coverage === null
          ? `${num(outcomes.screened)} people were screened in ${place}. Coverage is not available because no enumerated count was returned.`
          : `In ${place}, ${pct(coverage)} of the enumerated population has been screened (${num(outcomes.screened)} of ${num(unscreened.enumerated)} people).`,
        change: changeOf(outcomes.change.screened, "screened vs previous period"),
        facts: [
          { label: "Coverage", value: pct(coverage), band: band(coverage, aim("coverage")) },
          { label: "Screened", value: num(outcomes.screened) },
          { label: "Chest X-rays", value: num(outcomes.cxr) },
          { label: "Presumptive TB", value: num(outcomes.presumptive) },
        ],
        ...coverageBars(breakdown, "highest", 6).answer,
        link: OPEN.screening,
      };
    },
  }),
  defineQuestion({
    id: "cxr", group: "Screening", text: "How many people have had a chest X-ray?", needs: ["outcomes"],
    followUps: ["presumptive", "coverage"],
    answer: ({ outcomes }, { place }) => {
      const share = ratio(outcomes.cxr, outcomes.cxrEligible);
      return {
        title: "Chest X-ray",
        text: `${num(outcomes.cxr)} people have had a chest X-ray in ${place}, ${pct(share)} of the ${num(outcomes.cxrEligible)} eligible.`,
        change: changeOf(outcomes.change.cxr, "vs previous period"),
        facts: [
          { label: "Chest X-ray done", value: num(outcomes.cxr) },
          { label: "Of eligible", value: pct(share), band: band(share, aim("cxr")) },
          { label: "Eligible", value: num(outcomes.cxrEligible) },
          ...aimFact(aim("cxr")),
        ],
        link: OPEN.overview,
      };
    },
  }),
  defineQuestion({
    id: "presumptive", group: "Screening", text: "How many people are presumptive TB?", needs: ["outcomes"],
    followUps: ["diagnosed", "cxr"],
    answer: ({ outcomes }, { place }) => ({
      title: "Presumptive TB",
      text: `${num(outcomes.presumptive)} people are presumptive TB in ${place}, ${pct(ratio(outcomes.presumptive, outcomes.screened))} of those screened.`,
      change: changeOf(outcomes.change.presumptive, "vs previous period"),
      facts: [
        { label: "Presumptive TB", value: num(outcomes.presumptive) },
        { label: "Sputum collected", value: num(outcomes.sputumCollected) },
        { label: "Truenat tested", value: num(outcomes.truenat) },
      ],
      link: OPEN.overview,
    }),
  }),
  defineQuestion({
    id: "diagnosed", group: "Diagnosis & treatment", text: "How many people were diagnosed with TB?", needs: ["outcomes"],
    followUps: ["waiting", "initiation", "define-nns"],
    answer: ({ outcomes }, { place }) => {
      const nns = outcomes.tbDetected > 0 ? Math.round(outcomes.screened / outcomes.tbDetected) : null;
      const positivity = ratio(outcomes.conf, outcomes.truenat);
      return {
        title: "TB diagnosed",
        text: `${num(outcomes.tbDetected)} people were diagnosed with TB in ${place}.`
          + (nns === null ? "" : ` About ${num(nns)} people were screened for each person diagnosed.`),
        change: changeOf(outcomes.change.tbDetected, "vs previous period"),
        facts: [
          { label: "TB diagnosed", value: num(outcomes.tbDetected) },
          { label: "NNS", value: num(nns) },
          { label: "Positivity", value: pct(positivity) },
        ],
        link: OPEN.overview,
      };
    },
  }),
  defineQuestion({
    id: "waiting", group: "Diagnosis & treatment", text: "How many people are waiting for treatment?", needs: ["followup"],
    followUps: ["initiation", "diagnosed"],
    answer: ({ followup }, { place }) => {
      const count = (key: string) => followup.lists.find((list) => list.key === key)?.count ?? null;
      const waiting = count("noTx");
      const drtb = count("noDrtbTx");
      return {
        title: "Waiting for treatment",
        text: waiting === null
          ? `The API did not return the list of people waiting for treatment in ${place}.`
          : `${num(waiting)} people diagnosed with TB in ${place} have not started treatment.`,
        facts: [
          { label: "Diagnosed, not on treatment", value: num(waiting), band: waiting === null ? undefined : waiting > 0 ? "bad" : "ok" },
          { label: "RR / MDR-TB not started", value: num(drtb) },
        ],
        badge: waiting ? { text: "Follow up today", band: "bad" } : undefined,
        link: OPEN.needsAction,
      };
    },
  }),
  defineQuestion({
    id: "initiation", group: "Diagnosis & treatment", text: "Is treatment initiation meeting the benchmark?", needs: ["outcomes"],
    followUps: ["waiting", "define-initiation"],
    answer: ({ outcomes }, { place }) => {
      const initiation = ratio(outcomes.treated, outcomes.tbDetected);
      const target = aim("initiation");
      const met = initiation !== null && target !== null ? initiation >= target : null;
      const verdict = met === null ? "" : met ? " The benchmark is met." : ` That is ${(target! - initiation!).toFixed(1)} percentage points short.`;
      return {
        title: "Treatment initiation",
        text: initiation === null
          ? `No one has been diagnosed with TB in ${place}, so treatment initiation cannot be worked out.`
          : `Treatment initiation in ${place} is ${pct(initiation)}${target === null ? "." : ` against an aim of at least ${target}%.`}${verdict}`,
        facts: [
          { label: "Initiation", value: pct(initiation), band: band(initiation, target) },
          { label: "Started / diagnosed", value: `${num(outcomes.treated)} / ${num(outcomes.tbDetected)}` },
          ...aimFact(target),
        ],
        badge: met === null ? undefined : met ? { text: "Benchmark met", band: "ok" } : { text: "Below benchmark", band: "bad" },
        link: OPEN.cascade,
      };
    },
  }),
  defineQuestion({
    id: "camps", group: "Villages & camps", text: "How many camps have been conducted?", needs: ["camps"],
    followUps: ["mop-up", "households"],
    answer: ({ camps }, { place }) => ({
      title: "Camps",
      text: `${num(camps.summary.conducted)} camps have been conducted in ${place} and ${num(camps.summary.ongoing)} are running now.`,
      facts: [
        { label: "Conducted", value: num(camps.summary.conducted) },
        { label: "Ongoing", value: num(camps.summary.ongoing) },
        { label: "Villages", value: num(camps.summary.villages) },
        { label: "Teams", value: num(camps.summary.teams) },
      ],
      link: OPEN.villages,
    }),
  }),
  defineQuestion({
    id: "mop-up", group: "Villages & camps", text: "How many villages need mop-up?", needs: ["camps"],
    followUps: ["lowest-coverage-areas", "define-mop-up"],
    answer: ({ camps }, { place }) => {
      const { mopUp, mopUpThreshold } = camps.summary;
      const lowest = [...(camps.mopUpVillages ?? [])]
        .sort((a, b) => (a.coverage ?? Infinity) - (b.coverage ?? Infinity)).slice(0, 5);
      return {
        title: "Villages needing mop-up",
        text: mopUp === null
          ? `The API did not return a mop-up count for ${place}.`
          : `${num(mopUp)} villages in ${place} finished their camp below the mop-up threshold${mopUpThreshold === null ? "" : ` of ${mopUpThreshold}%`}.`,
        facts: [
          { label: "Villages to mop up", value: num(mopUp), band: mopUp === null ? undefined : mopUp > 0 ? "warn" : "ok" },
          ...(mopUpThreshold === null ? [] : [{ label: "Threshold", value: `${mopUpThreshold}%` }]),
        ],
        table: lowest.length ? {
          title: "Lowest coverage among them",
          columns: ["Village", "Screened of enumerated", "Coverage"],
          rows: lowest.map((village) => [village.name, `${num(village.screened)} of ${num(village.enumerated)}`, pct(village.coverage)]),
        } : undefined,
        link: OPEN.needsAction,
      };
    },
  }),
  defineQuestion({
    id: "households", group: "Villages & camps", text: "How many households are registered?", needs: ["outcomes"],
    followUps: ["camps", "coverage"],
    answer: ({ outcomes }, { place }) => ({
      title: "Households",
      text: outcomes.households === null
        ? `The API did not return a household count for ${place}.`
        : `${num(outcomes.households)} unique households have been registered in ${place}.`,
      change: changeOf(outcomes.change.households, "vs previous period"),
      facts: [{ label: "Households", value: num(outcomes.households) }],
      link: OPEN.overview,
    }),
  }),
  coverageRanking("lowest"),
  coverageRanking("highest"),
  defineQuestion({
    id: "summary", group: "Summary & data", text: "Give me a summary", needs: ["outcomes", "unscreened", "followup"],
    followUps: ["waiting", "mop-up", "initiation"],
    answer: ({ outcomes, unscreened, followup }, { place }) => {
      const coverage = ratio(outcomes.screened, unscreened.enumerated);
      const initiation = ratio(outcomes.treated, outcomes.tbDetected);
      const waiting = followup.lists.find((list) => list.key === "noTx")?.count ?? null;
      return {
        title: "Summary",
        text: `In ${place}, ${num(outcomes.screened)} people were screened (${pct(coverage)} coverage), `
          + `${num(outcomes.tbDetected)} were diagnosed with TB and ${num(outcomes.treated)} started treatment (${pct(initiation)}).`
          + (waiting === null ? "" : ` ${num(waiting)} are waiting to start.`),
        facts: [
          { label: "Coverage", value: pct(coverage), band: band(coverage, aim("coverage")) },
          { label: "TB diagnosed", value: num(outcomes.tbDetected) },
          { label: "Initiation", value: pct(initiation), band: band(initiation, aim("initiation")) },
          { label: "Waiting for treatment", value: num(waiting) },
        ],
        link: OPEN.overview,
      };
    },
  }),
  defineQuestion({
    id: "refreshed", group: "Summary & data", text: "When was the data last updated?", needs: ["followup"],
    followUps: ["summary"],
    answer: ({ followup }) => ({
      title: "Data freshness",
      text: followup.reportingAsOf
        ? `The data was last refreshed at ${followup.reportingAsOf.replace("T", " ").slice(0, 16)}.`
        : "The API did not report when the data was last refreshed.",
      link: OPEN.needsAction,
    }),
  }),
  defineQuestion({
    id: "define-coverage", group: "Glossary", text: "What does coverage mean?", needs: [], followUps: ["coverage"],
    answer: () => ({
      title: "Screening coverage",
      text: "Screening coverage is people screened divided by people enumerated (registered) in the area."
        + (aim("coverage") === null ? "" : ` The programme aims for at least ${aim("coverage")}%.`),
      link: OPEN.overview,
    }),
  }),
  defineQuestion({
    id: "define-nns", group: "Glossary", text: "What does NNS mean?", needs: [], followUps: ["diagnosed"],
    answer: () => ({
      title: "Number needed to screen (NNS)",
      text: "NNS is people screened divided by people diagnosed with TB. A lower number means screening finds TB more efficiently.",
      link: OPEN.overview,
    }),
  }),
  defineQuestion({
    id: "define-positivity", group: "Glossary", text: "What does positivity mean?", needs: [], followUps: ["diagnosed"],
    answer: () => ({ title: "Positivity", text: "Positivity is confirmed TB cases divided by people tested on Truenat.", link: OPEN.overview }),
  }),
  defineQuestion({
    id: "define-initiation", group: "Glossary", text: "What does treatment initiation mean?", needs: [], followUps: ["initiation"],
    answer: () => ({
      title: "Treatment initiation",
      text: "Treatment initiation is people started on treatment divided by people diagnosed with TB."
        + (aim("initiation") === null ? "" : ` The benchmark is at least ${aim("initiation")}%.`),
      link: OPEN.cascade,
    }),
  }),
  defineQuestion({
    id: "define-mop-up", group: "Glossary", text: "What does mop-up mean?", needs: [], followUps: ["mop-up"],
    answer: () => ({
      title: "Mop-up",
      text: "A village needs a mop-up round when its camp has finished and screening coverage closed below the mop-up threshold.",
      link: OPEN.needsAction,
    }),
  }),
];
