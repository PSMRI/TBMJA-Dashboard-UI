import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { Provider } from "react-redux";
import { renderToStaticMarkup } from "react-dom/server";
import * as fixture from "./fixtures/camps-dashboard.mjs";
import { INITIAL_FILTERS } from "../src/types/filters.ts";
import { parseCamps, parseVillageCamp } from "../src/lib/api/adapters/campsAdapter.ts";
import { parseAnalysis, parseBreakdown, parseCoverage, parseFollowup, parseIndicators, parseMatrix, parseOutcomes, parseUnscreened, parseWeekly } from "../src/lib/api/adapters/dashboardAdapter.ts";
import { campsModel } from "../src/features/villages/campsModel.ts";
import { matrixModel } from "../src/features/matrix/matrixModel.ts";
import { dashboardModel } from "../src/features/overview/dashboardModel.ts";
import { needsActionModel } from "../src/features/needs-action/needsActionModel.ts";
import { QueueCard } from "../src/components/panels/QueueCard.tsx";
import { cascadeModel } from "../src/features/cascade/cascadeModel.ts";
import { indicatorsModel } from "../src/features/fcsds/indicatorsModel.ts";
import { CampSummary } from "../src/features/villages/CampSummary.tsx";

process.env.NEXT_PUBLIC_API_BASE_URL = "https://java.test";
process.env.NEXT_PUBLIC_DASHBOARD_SOURCE = "api";
process.env.NEXT_PUBLIC_CAMPS_SOURCE = "api";
process.env.NEXT_PUBLIC_FILTERS_SOURCE = "api";
process.env.TBMJA_TEST_NAVIGATION = "true";
// Hooks read the filter profile of the current screen; these tests run on one that keeps the default filters.
globalThis.__testLocation = { pathname: "/beneficiaries" };
process.env.NEXT_PUBLIC_LIVE_OUTCOMES_ENABLED = "false";
const { campsApi } = await import("../src/lib/api/endpoints/campsApi.ts");
const { dashboardApi } = await import("../src/lib/api/endpoints/dashboardApi.ts");
const { useProgrammeDashboard } = await import("../src/features/overview/useProgrammeDashboard.ts");
const { useProgrammeCamps } = await import("../src/features/villages/useProgrammeCamps.ts");
const { useProgrammeMatrix } = await import("../src/features/matrix/useProgrammeMatrix.ts");
const { useProgrammeIndicators } = await import("../src/features/fcsds/useProgrammeIndicators.ts");
const { OverviewPage } = await import("../src/features/overview/OverviewPage.tsx");
const { VillagesPage } = await import("../src/features/villages/VillagesPage.tsx");
const { MatrixPage } = await import("../src/features/matrix/MatrixPage.tsx");
const { screenStore } = await import("./support/dashboard-render.mjs");

const cases = [
  ["getCamps", "/api/camps", fixture.camps],
  ["getVillageSummary", "/api/dashboard/village-summary", fixture.villageSummary],
  ["getIndicators", "/api/dashboard/indicators", fixture.indicators],
  ["getOutcomes", "/api/dashboard/outcomes", fixture.outcomes],
  ["getMatrix", "/api/dashboard/matrix", fixture.matrix],
  ["getUnscreened", "/api/dashboard/unscreened", fixture.unscreened],
  ["getRegistrations", "/api/dashboard/registrations", fixture.registrations],
  ["getHouseholds", "/api/dashboard/households", fixture.households],
  ["getCoverage", "/api/dashboard/coverage", fixture.coverage],
  ["getWeekly", "/api/dashboard/weekly", fixture.weekly],
  ["getAnalysis", "/api/dashboard/analysis", fixture.analysis],
  ["getFollowup", "/api/dashboard/followup", fixture.followup],
];
const context = { params: { state: "5", district: "151", tu: "1352", facility: "165126", village: "6677", team: "403", from: "2026-09-01", to: "2026-11-30", campStatus: "CONDUCTED" }, sessionKey: "user-a" };
const endpoint = (name) => campsApi.endpoints[name] ?? dashboardApi.endpoints[name];
const session = { userId: "user-a", scope: { level: "national" } };

async function withRequests(fetcher, run, filters = INITIAL_FILTERS, activeSession = session) {
  const original = globalThis.fetch;
  globalThis.fetch = fetcher;
  const store = screenStore({ filters, auth: { session: activeSession } });
  const subscriptions = [];
  const request = (name, args = context) => {
    const subscription = store.dispatch(endpoint(name).initiate(args));
    subscriptions.push(subscription);
    return subscription;
  };
  try { await run(request, store); }
  finally {
    subscriptions.forEach((subscription) => subscription.unsubscribe());
    store.dispatch(dashboardApi.util.resetApiState());
    globalThis.fetch = original;
  }
}

for (const [name, path, response] of cases) {
  test(`${name} calls ${path} using shared filters, credentials and cache`, async () => {
    let calls = 0;
    await withRequests(async (request) => {
      calls++;
      const url = new URL(request.url);
      assert.equal(url.origin, "https://java.test");
      assert.equal(url.pathname, path);
      assert.equal(request.method, "GET");
      assert.equal(request.credentials, "include");
      assert.equal(request.headers.get("Accept"), "application/json");
      assert.equal(request.headers.has("Jwttoken"), false);
      assert.equal(url.searchParams.has("sessionKey"), false);
      for (const [key, value] of Object.entries(context.params)) assert.equal(url.searchParams.get(key), value);
      return Response.json(response);
    }, async (request) => {
      const first = await request(name).unwrap();
      const second = await request(name).unwrap();
      assert.deepEqual(first, second);
      assert.equal(calls, 1);
    });
  });
}

test("each endpoint preserves unauthorized and invalid-contract errors without sample fallback", async () => {
  for (const [name] of cases) {
    await withRequests(async () => Response.json({ error: "denied" }, { status: 401 }), async (request) => {
      const result = await request(name);
      assert.equal(result.error.status, 401, name);
      assert.equal(result.data, undefined, name);
    });
    await withRequests(async () => Response.json({ unexpected: true }), async (request) => {
      const result = await request(name);
      assert.equal(result.error.status, "CUSTOM_ERROR", name);
      assert.equal(result.data, undefined, name);
    });
  }
});

test("village summary requires a selected village before sending a request", async () => {
  await withRequests(async () => { assert.fail("No request should be sent"); }, async (request) => {
    assert.equal((await request("getVillageSummary", { params: {}, sessionKey: "user-a" })).error.status, "CUSTOM_ERROR");
  });
});

test("village summary rejects a different location returned for the selected village", async () => {
  await withRequests(async () => Response.json({ ...fixture.villageSummary, village: { ...fixture.villageSummary.village, villageId: 999 } }), async (request) => {
    const result = await request("getVillageSummary");
    assert.equal(result.error.status, "CUSTOM_ERROR");
    assert.equal(result.data, undefined);
  });
});

test("camps remain separate from screened counts, aggregate teams by village and preserve unknown plans", () => {
  const data = parseCamps(fixture.camps);
  const second = { ...data.camps[0], id: "409-6677", people: 100, names: { ...data.camps[0].names, team: "Van 2" } };
  const model = campsModel({ ...data, camps: [...data.camps, second] }, INITIAL_FILTERS);
  assert.equal(model.rows.length, 1);
  assert.equal(model.rows[0].team, "Van 1, Van 2");
  assert.equal(model.rows[0].screened, null);
  assert.equal(model.totals.screened, null);
  const detailed = campsModel(data, INITIAL_FILTERS, parseVillageCamp(fixture.villageSummary));
  assert.equal(detailed.summary.screened, 4042);
  assert.equal(detailed.summary.estimatedPopulation, null);
  assert.equal(detailed.summary.estimatedCampDays, null);
  assert.equal(detailed.rows[0].screened, 4042);
  const html = renderToStaticMarkup(createElement(CampSummary, { summary: detailed.summary }));
  assert.doesNotMatch(html, /NaN|Infinity|undefined|null/);
  assert.match(html, /4,042/);
});

test("matrix excludes pregnancy overlap and preserves undefined percentages and real discrepancies", () => {
  const matrix = parseMatrix(fixture.matrix);
  assert.equal(matrix.total.screened, 7972);
  assert.equal(matrix.total.truenatDone, 33);
  assert.equal(matrix.rows.find((row) => row.id === "PW").excludedFromTotal, true);
  assert.equal(matrix.rows.find((row) => row.id === "T").cxrPct, null);
  const model = matrixModel(matrix, parseUnscreened(fixture.unscreened), "Raichur");
  assert.equal(model.unscreened.reasons.length, 0);
  assert.equal(model.checks.find((check) => check.label === "Matrix matches screened population").passed, false);
});

test("matrix accepts a Total row with no group but still rejects unclassifiable rows", () => {
  const total = { k: "ALL", l: "Total", grp: null, scr: 7972, cxr: 519, tn: 33, cxrEligible: 7963, tnEligible: 7933, cxrPct: 6.5, tnPct: 0.4 };
  const matrix = parseMatrix({ matrix: [...fixture.matrix.matrix, total] });
  assert.equal(matrix.total.screened, 7972);
  assert.equal(matrix.rows.some((row) => row.id === "ALL"), false);
  assert.throws(() => parseMatrix({ matrix: [{ ...total, k: "X", l: "Other" }] }), /unknown matrix group/);
});

test("weekly uses structured dates/counts and discards server SVG; unknown series stay unavailable", () => {
  const weekly = parseWeekly(fixture.weekly);
  assert.equal("svg" in weekly, false);
  const data = dashboardModel(parseOutcomes(fixture.outcomes), INITIAL_FILTERS, { weekly });
  assert.deepEqual(data.weekly[0], { week: "2026-09-01", screened: 818, cxr: null, presumptive: null });
  assert.deepEqual(data.kpis[0].trend, [818, 849]);
  assert.deepEqual(data.kpis[1].trend, []);
  assert.equal(data.kpis[0].changePct, null);
  assert.equal(data.cascadeFunnel.find((row) => row.stage === "Sputum collected").count, null);
  assert.deepEqual(data.breakdown, []);
});

test("outcomes extras feed the Overview, and stay null when the API omits or malforms them", () => {
  const extras = { sputumCollected: 8213, households: 4419, change: { screened: -96.7, cxr: 9.1, presumptive: 6.8, tbDetected: -2.1, treated: 3.5, households: -92 },
    tbFound: { bacteriologicallyConfirmed: 4263, rifampicinResistant: 1872, drugSensitive: 2391, clinicallyDiagnosed: null } };
  const outcomes = parseOutcomes({ ...fixture.outcomes, ...extras });
  assert.deepEqual(outcomes.change, extras.change);
  assert.deepEqual(outcomes.tbFound, extras.tbFound);
  const data = dashboardModel(outcomes, INITIAL_FILTERS);
  assert.deepEqual(data.kpis.map((kpi) => kpi.changePct), [-96.7, 9.1, 6.8, -2.1, 3.5, -92]);
  const households = data.kpis[5];
  assert.deepEqual([households.label, households.value, households.subText, households.trend, households.href], ["Households", 4419, "Unique households registered", [55238, 4419], "/villages"]);
  assert.equal(households.icon, "house");
  // A backend that does not send households leaves the card unavailable, never zero.
  const without = dashboardModel(parseOutcomes(fixture.outcomes), INITIAL_FILTERS).kpis[5];
  assert.deepEqual([without.value, without.changePct], [null, null]);
  const sputum = data.cascadeFunnel.find((row) => row.stage === "Sputum collected");
  assert.equal(sputum.count, 8213);
  assert.equal(sputum.rateLabel, undefined);
  assert.match(data.kpis[2].subText, /8,213 sputum collected/);
  const within = dashboardModel(parseOutcomes({ ...fixture.outcomes, sputumCollected: 100 }), INITIAL_FILTERS);
  assert.match(within.cascadeFunnel.find((row) => row.stage === "Sputum collected").rateLabel, /of presumptive/);
  const bare = parseOutcomes(fixture.outcomes);
  assert.equal(bare.sputumCollected, null);
  assert.ok(Object.values(bare.change).every((value) => value === null));
  const bad = parseOutcomes({ ...fixture.outcomes, sputumCollected: -4, change: { screened: "x" }, tbFound: [] });
  assert.equal(bad.sputumCollected, null);
  assert.equal(bad.change.screened, null);
});

test("breakdown feeds the Overview charts and table, leaving out chart rows that have no coverage", () => {
  const row = (id, name, extra = {}) => ({ id, name, screened: 1114, enumerated: 105090, coverage: 1.1, presumptive: 723, detected: 448, treated: 56, yieldPerLakh: 40215.4, ...extra });
  const breakdown = parseBreakdown({ level: "state", rows: [row("8", "Odisha"), row(1, "Andhra Pradesh", { coverage: null, yieldPerLakh: null })] });
  assert.equal(breakdown.rows[1].id, "1");
  assert.equal(breakdown.rows[1].coverage, null);
  const data = dashboardModel(parseOutcomes(fixture.outcomes), INITIAL_FILTERS, { breakdown });
  assert.deepEqual(data.breakdown, [{ name: "Odisha", coverage: 1.1, yieldPerLakh: 40215.4, screened: 1114 }]);
  assert.deepEqual(data.performance.map((r) => [r.id, r.name, r.coverage]), [["8", "Odisha", 1.1], ["1", "Andhra Pradesh", null]]);
  assert.deepEqual(dashboardModel(parseOutcomes(fixture.outcomes), INITIAL_FILTERS).performance, []);
  assert.throws(() => parseBreakdown({ rows: [row("8", "A"), row("8", "B")] }), /duplicate/);
  assert.throws(() => parseBreakdown({ rows: [row("8", "A", { screened: -1 })] }), /screened/);
});

test("cascade benchmarks come from outcomes and unscreened; missing counts stay unavailable", () => {
  const outcomes = parseOutcomes({ ...fixture.outcomes, sputumCollected: 40, symptomatic: 500, abnormalCxr: 30 });
  const rows = cascadeModel(outcomes, { unscreened: parseUnscreened(fixture.unscreened) }).benchmarkTable;
  const row = (name) => rows.find((r) => r.indicator === name);
  assert.equal(rows.length, 12);
  assert.equal(row("Screening coverage").result, `${(7970 / 10184 * 100).toFixed(1)}%`);
  assert.equal(row("Screening coverage").numerator, "7,970");
  // Truenat completion is Truenat done ÷ presumptive (tnEligible), as on Overview and in the backend.
  assert.equal(row("NAAT completion").result, `${(33 / 7931 * 100).toFixed(1)}%`);
  assert.equal(row("NAAT completion").denominator, "7,931");
  assert.equal(row("Presumptive % of screened").numerator, "7,931");
  assert.equal(row("Treatment initiation").denominator, "22");
  assert.deepEqual([row("RR/MDR-TB treatment initiation").numerator, row("RR/MDR-TB treatment initiation").denominator], ["0", "8"]);
  assert.equal(row("Number needed to screen").result, "362");
  assert.equal(row("Diagnosed, not yet on treatment").result, "20");
  assert.equal(row("Diagnosed, not yet on treatment").status, "red");
  // Initiation and "not on treatment" use everyone diagnosed (2.0), not only confirmed cases, like the backend's noTx.
  const fewerConfirmed = cascadeModel(parseOutcomes({ ...fixture.outcomes, conf: 10 })).benchmarkTable;
  const confRow = (name) => fewerConfirmed.find((r) => r.indicator === name);
  assert.deepEqual([confRow("Treatment initiation").denominator, confRow("Treatment initiation").result], ["22", `${(2 / 22 * 100).toFixed(1)}%`]);
  assert.equal(confRow("Diagnosed, not yet on treatment").result, "20");
  // Without the optional counts, those rows show "—" and no status instead of a made-up 0.
  const bare = cascadeModel(parseOutcomes(fixture.outcomes)).benchmarkTable;
  for (const name of ["Abnormal CXR %", "Screening coverage"]) {
    const missing = bare.find((r) => r.indicator === name);
    assert.equal(missing.result, "—", name);
    assert.equal(missing.status, null, name);
  }
  assert.equal(bare.find((r) => r.indicator === "CXR coverage").numerator, "519");
});

test("cascade district table keeps districts together by state and leaves missing columns empty", () => {
  const area = (id, name, parentName, extra = {}) => ({ id, name, screened: 100, enumerated: 1000, presumptive: 10, detected: 5, treated: 2, coverage: 10, yieldPerLakh: 5000, ...(parentName ? { parentId: "s", parentName } : {}), ...extra });
  const districts = parseBreakdown({ level: "district", rows: [
    area("1", "NDB", "MH", { cxr: 90, abnormalCxr: 7, sputum: 9, truenat: 8 }), area("2", "BSW", "RJ"), area("3", "GDC", "MH"),
  ] });
  const table = cascadeModel(parseOutcomes(fixture.outcomes), { districts }).summary;
  assert.deepEqual(table.map((r) => [r.state, r.district]), [["MH", "NDB"], ["MH", "GDC"], ["RJ", "BSW"]]);
  assert.equal(table[0].cxrDone, 90);
  assert.equal(table[0].abnormalCxr, 7);
  assert.equal(table[1].cxrDone, null);
  assert.deepEqual([cascadeModel(parseOutcomes(fixture.outcomes)).bySex, cascadeModel(parseOutcomes(fixture.outcomes)).monthlyProgress], [[], []]);
});

test("Overview coverage uses enumerated population and eligible test denominators", () => {
  const outcomes = { ...parseOutcomes(fixture.outcomes), cxrEligible: 1000, tnEligible: 100 };
  const data = dashboardModel(outcomes, INITIAL_FILTERS, { unscreened: parseUnscreened(fixture.unscreened), analysis: parseAnalysis(fixture.analysis) });
  assert.equal(data.benchmarks.find((row) => row.id === "coverage").value, 7970 / 10184 * 100);
  assert.equal(data.benchmarks.find((row) => row.id === "cxr").value, 51.9);
  assert.equal(data.benchmarks.find((row) => row.id === "truenat").value, 33);
  assert.equal(parseCoverage(fixture.coverage).registrations.total, 9874);
  assert.equal(parseCoverage(fixture.coverage).households.total, 1895);
  assert.ok(data.howTbWasFound.every((row) => row.value === null));
});

test("indicators join by stable code without invented quarterly targets, monthly shares or disaggregation", () => {
  const data = parseIndicators({ ...fixture.indicators, period: { from: "2026-10-01", to: "2026-11-30" }, indicators: [
    ...fixture.indicators.indicators, { code: "3.1", name: "Unavailable", available: false, value: 0, reason: "No logic" },
  ] });
  const report = indicatorsModel(data);
  const rows = report.sections.flatMap((section) => section.indicators);
  assert.equal(rows.find((row) => row.id === "1.0").actual, 7970);
  assert.equal(rows.find((row) => row.id === "3.1").actual, null);
  assert.equal(rows.find((row) => row.id === "1.0").target, null);
  assert.equal(rows.find((row) => row.id === "1.0").splits, undefined);
  assert.equal(report.monthlyVolumes.length, 0);
  // The report asks the API for the quarter itself, so an actual is never hidden because of the period buttons.
  assert.deepEqual([report.quarterName, report.monthLabels], ["Q4", ["Oct", "Nov", "Dec"]]);
  assert.equal(indicatorsModel(parseIndicators(fixture.indicators)).sections[0].indicators[0].actual, 7970);
});

test("empty results remain real empties and malformed counts/IDs are rejected", () => {
  const empty = parseCamps({ ...fixture.camps, camps: [], summary: { total: 0, conducted: 0, ongoing: 0, villages: 0, teams: 0, people: 0 } });
  assert.deepEqual(campsModel(empty, INITIAL_FILTERS).rows, []);
  assert.equal(parseMatrix({ matrix: [] }).total.screened, 0);
  assert.deepEqual(parseWeekly({ weekly: [] }).weekly, []);
  assert.deepEqual(parseAnalysis({ pies: [] }).pies, []);
  assert.throws(() => parseOutcomes({ ...fixture.outcomes, screened: -1 }), /count/);
  assert.throws(() => parseCamps({ ...fixture.camps, camps: [fixture.camps.camps[0], fixture.camps.camps[0]] }), /unique/);
  assert.throws(() => parseWeekly({ weekly: [{ d: "2026-02-30", main: 1 }] }), /valid/);
  assert.throws(() => parseIndicators({ ...fixture.indicators, period: { from: "2026-10-01", to: "2026-10-99" } }), /calendar date/);
});

test("zero eligible populations leave percentages unavailable without NaN or fabricated coverage", () => {
  const data = dashboardModel({ ...parseOutcomes(fixture.outcomes), cxrEligible: 0, tnEligible: 0 }, INITIAL_FILTERS);
  assert.equal(data.benchmarks.find((row) => row.id === "cxr").value, null);
  assert.equal(data.benchmarks.find((row) => row.id === "truenat").value, null);
  const summary = campsModel(parseCamps(fixture.camps), INITIAL_FILTERS, parseVillageCamp({
    ...fixture.villageSummary, population: { estimated: null, enumerated: 0, screened: 0, unscreened: 0 },
  })).summary;
  assert.equal(summary.coverage, null);
  assert.equal(summary.mopUpRequired, null);
});

const hookResult = (hook, store) => {
  let value;
  function Probe() { value = hook(); return null; }
  renderToStaticMarkup(createElement(Provider, { store }, createElement(Probe)));
  return value;
};
const allResponse = (request) => {
  const path = new URL(request.url).pathname;
  const entry = cases.find(([, endpointPath]) => endpointPath === path);
  if (!entry) assert.fail(`Unexpected path ${path}`);
  return Response.json(entry[2]);
};

test("feature hooks consume current API cache without loading sample data", async () => {
  await withRequests(allResponse, async (request, store) => {
    const args = { params: {}, sessionKey: "user-a" };
    for (const name of ["getOutcomes", "getIndicators", "getWeekly", "getUnscreened", "getAnalysis", "getCamps", "getMatrix"]) await request(name, args).unwrap();
    assert.equal(hookResult(useProgrammeDashboard, store).data.kpis[0].value, 7970);
    assert.equal(hookResult(useProgrammeCamps, store).data.rows[0].id, "6677");
    assert.equal(hookResult(useProgrammeMatrix, store).data.total.screened, 7972);
    assert.equal(hookResult(useProgrammeIndicators, store).status, "succeeded");
    for (const Component of [OverviewPage, VillagesPage, MatrixPage]) {
      const html = renderToStaticMarkup(createElement(Provider, { store }, createElement(Component)));
      assert.doesNotMatch(html, /NaN|Infinity|undefined|null/);
    }
  });
});

test("new filter contexts do not render cached figures from a previous selection", async () => {
  const filters = { ...INITIAL_FILTERS, state: "6" };
  await withRequests(allResponse, async (request, store) => {
    await request("getOutcomes", { params: { state: "5" }, sessionKey: "user-a" }).unwrap();
    const result = hookResult(useProgrammeDashboard, store);
    assert.equal(result.data, null);
    assert.equal(result.status, "loading");
  }, filters);
});

test("matching filters from different sessions use separate dashboard cache entries", async () => {
  let calls = 0;
  await withRequests(async () => { calls++; return Response.json(fixture.outcomes); }, async (request) => {
    await request("getOutcomes", { params: {}, sessionKey: "user-a" }).unwrap();
    await request("getOutcomes", { params: {}, sessionKey: "user-b" }).unwrap();
    assert.equal(calls, 2);
  });
});

test("a missing session does not expose previously cached dashboard values", async () => {
  await withRequests(allResponse, async (request, store) => {
    await request("getOutcomes", { params: {}, sessionKey: "user-a" }).unwrap();
    assert.equal(hookResult(useProgrammeDashboard, store).data, null);
  }, INITIAL_FILTERS, null);
});

test("secondary API failure keeps outcome cards live and leaves that chart unavailable", async () => {
  await withRequests(async (request) => new URL(request.url).pathname === "/api/dashboard/weekly"
    ? Response.json({ error: "unavailable" }, { status: 500 }) : allResponse(request), async (request, store) => {
    const args = { params: {}, sessionKey: "user-a" };
    await request("getOutcomes", args).unwrap();
    await request("getWeekly", args);
    const result = hookResult(useProgrammeDashboard, store);
    assert.equal(result.data.kpis[0].value, 7970);
    assert.deepEqual(result.data.weekly, []);
    assert.match(result.partialError, /500/);
  });
});

test("village rows use screened, enumerated and mopUpRequired when the camps list sends them", () => {
  const camp = { ...fixture.camps.camps[0] };
  const rowOf = (extra) => campsModel(parseCamps({ ...fixture.camps, camps: [{ ...camp, ...extra }] }), INITIAL_FILTERS).rows[0];
  const sent = rowOf({ screened: 800, enumerated: 1000, mopUpRequired: true });
  assert.deepEqual([sent.screened, sent.coverage, sent.mopUpRequired], [800, 80, true]);
  const derived = rowOf({ status: "CONDUCTED", screened: 900, enumerated: 1000 });
  assert.deepEqual([derived.coverage, derived.mopUpRequired], [90, false]);
  const none = rowOf({});
  assert.deepEqual([none.screened, none.coverage, none.mopUpRequired], [null, null, null]);
});

test("matrix shows symptom screening (sym) with its percentage, and the unscreened note reaches the panel", () => {
  const row = (k, grp, scr, sym) => ({ k, l: k, grp, scr, sym, symPct: 95.1, cxr: 0, tn: 0, cxrEligible: sym, tnEligible: 0, cxrPct: null, tnPct: null });
  const matrix = parseMatrix({ matrix: [row("F", "By sex", 4209, 3897), row("ALL", "Total", 10601, 10081)] });
  assert.deepEqual([matrix.rows[0].screened, matrix.rows[0].screenedPct, matrix.total.screened], [3897, 95.1, 10081]);
  const unscreened = parseUnscreened({ enumerated: 1019424, reached: 10081, total: 1009343, male: 0, female: 0, trans: 0, unknown: 0, noId: 0, pregnant: 0, children15: 0, reasons: [], note: "Not recorded in AMRIT" });
  const model = matrixModel(matrix, unscreened, "All states");
  assert.equal(model.unscreened.note, "Not recorded in AMRIT");
  assert.ok(!model.checks.some((c) => c.label === "Matrix matches screened population"));
});

test("cascade sex, age and monthly panels come from the indicator breakdowns; district columns read cxrDone and naatTested", () => {
  const part = (code, values) => values.map((value, i) => ({ code: `${code}.${i + 1}`, name: "x", group: i < 2 ? "sex" : "age", value, monthly: { "2026-11": value } }));
  const indicator = (code, value, parts, monthly) => ({ code, name: code, available: true, value, monthly, breakdown: part(code, parts) });
  const indicators = parseIndicators({
    people: 10601, period: { from: "2026-11-12", to: "2026-12-11" },
    indicators: [
      indicator("1.0", 10081, [6132, 3897, 1506, 8575], { "2026-11": 10081, "2026-12": 0, unknown: 5 }),
      indicator("1.1", 6392, [3899, 2441, 780, 5612], { "2026-11": 6392, "2026-12": 0 }),
      indicator("1.2", 6602, [3743, 2807, 1195, 5407]),
      indicator("3.0", 416, [260, 156, 104, 312]),
    ],
  });
  const unscreened = parseUnscreened({ enumerated: 1019424, reached: 10081, total: 1009343, male: 551549, female: 456240, trans: 879, unknown: 675, noId: 0, pregnant: 0, children15: 0, reasons: [], note: null });
  const model = cascadeModel(parseOutcomes(fixture.outcomes), { unscreened, indicators });
  const [male, female] = model.bySex;
  assert.deepEqual([male.group, male.enumerated, male.screened, male.presumptive, male.startedTreatment], ["Male", 557681, 6132, 3743, 260]);
  assert.equal(male.enumerated + female.enumerated + 931 + 675, 1019424);
  assert.deepEqual(model.byAge.map((row) => [row.group, row.screened, row.enumerated, row.coverage]), [["0–15 years", 1506, null, null], ["16 years and above", 8575, null, null]]);
  assert.ok(model.byAge[0].stageShares.every((stage) => stage.stage !== "Enumerated"));
  assert.deepEqual(model.monthlyProgress.map((row) => [row.month, row.screened, row.cxrDone, row.enumerated, row.sputumCollected]), [["Nov 2026", 10081, 6392, null, null], ["Dec 2026", 0, 0, null, null]]);
  assert.equal(model.monthlyPeriod, "12 Nov – 11 Dec 2026");
  assert.deepEqual(cascadeModel(parseOutcomes(fixture.outcomes)).bySex, []);
  const rows = parseBreakdown({ rows: [{ id: "1", name: "Koraput", screened: 1, enumerated: 2, presumptive: 1, detected: 1, treated: 0, coverage: 50, yieldPerLakh: null, cxrDone: 513, naatTested: 389 }] }).rows;
  assert.deepEqual([rows[0].cxr, rows[0].truenat], [513, 389]);
});

test("FCSDS report shows split rows, quarter months and monthly charts from the indicators response", () => {
  const part = (code, values, monthly) => values.map((value, i) => ({ code: `${code}.${i + 1}`, name: "x", group: i < 2 ? "sex" : "age", value, monthly }));
  const months = (nov, dec) => ({ "2026-10": 0, "2026-11": nov, "2026-12": dec, unknown: 9 });
  const indicator = (code, value, parts, extra = {}) => ({ code, name: code, available: true, value, monthly: months(value, 0), breakdown: part(code, parts, months(value, 0)), ...extra });
  const data = parseIndicators({
    people: 100, period: { from: "2026-10-01", to: "2026-12-11" }, quarter: { from: "2026-10-01", to: "2026-12-31", daysElapsed: 72, daysInQuarter: 92 },
    indicators: [
      indicator("1.0", 10081, [6132, 3897, 1506, 8575]), indicator("1.1", 6392, [3899, 2441, 780, 5612]),
      indicator("1.2", 6602, [3743, 2807, 1195, 5407]), indicator("2.0", 4055, [2547, 1508, 519, 3536]),
      indicator("3.3", 416, [260, 156, 104, 312], { partial: true, note: "3.1 and 3.2 have no logic yet, so this is 3.0 only" }),
      indicator("4.1", 1872, [1248, 624, 364, 1508]),
      { code: "3.1", name: "x", available: false, value: null, note: "No logic defined in the sheet", monthly: null, breakdown: null },
    ],
  });
  const report = indicatorsModel(data);
  assert.deepEqual([report.quarterLabel, report.monthLabels, report.daysElapsed, report.daysInQuarter], ["Q4 2026 (Oct – Dec)", ["Oct", "Nov", "Dec*"], 72, 92]);
  assert.match(report.footnote, /^\* Dec to date \(11 Dec\)/);
  const rows = report.sections.flatMap((section) => section.indicators);
  const screened = rows.find((row) => row.id === "1.0");
  assert.deepEqual([screened.actual, screened.months], [10081, [0, 10081, 0]]);
  assert.deepEqual(screened.splits.map((split) => [split.label, split.actual]), [["Male", 6132], ["Female", 3897], ["≤15 years", 1506], [">15 years", 8575]]);
  assert.equal(rows.find((row) => row.id === "3.3").note, "3.1 and 3.2 have no logic yet, so this is 3.0 only");
  assert.equal(rows.find((row) => row.id === "3.1").unavailableReason, "No logic defined in the sheet");
  assert.deepEqual(report.monthlyVolumes.map((point) => [point.month, point.screened, point.cxr, point.presumptive]), [["Oct", 0, 0, 0], ["Nov", 10081, 6392, 6602], ["Dec (to date)", 0, 0, 0]]);
  assert.deepEqual(report.monthlyCases[1], { month: "Nov", detected: 4055, treated: 416, drTb: 1872 });
});

test("FCSDS headings say which dates the actuals cover when the period is shorter than the quarter", () => {
  const indicators = (period) => parseIndicators({
    people: 1, period, quarter: { from: "2026-10-01", to: "2026-12-31", daysElapsed: 72, daysInQuarter: 92 },
    indicators: [{ code: "1.0", name: "x", available: true, value: 10081, monthly: { "2026-11": 10081, "2026-12": 0 }, breakdown: [] }],
  });
  const range = indicatorsModel(indicators({ from: "2026-11-12", to: "2026-12-11" }));
  assert.equal(range.actualLabel, "Actual (12 Nov – 11 Dec)");
  assert.match(range.footnote, /Actuals cover 12 Nov – 11 Dec, not the whole quarter/);
  assert.doesNotMatch(range.footnote, /quarter actual is the sum/);
  // Periods that are not the quarter so far get a range heading: before it, ending early, or across years.
  assert.equal(indicatorsModel(indicators({ from: "2026-09-01", to: "2026-12-11" })).actualLabel, "Actual (1 Sep – 11 Dec)");
  assert.equal(indicatorsModel(indicators({ from: "2026-10-01", to: "2026-10-31" })).actualLabel, "Actual (1 Oct – 31 Oct)");
  assert.equal(indicatorsModel(indicators({ from: "2026-12-01", to: "2027-01-11" })).actualLabel, "Actual (1 Dec 2026 – 11 Jan 2027)");
  // A period that starts with the quarter keeps the "Q4 actual" heading and the original footnote.
  const whole = indicatorsModel(indicators({ from: "2026-10-01", to: "2026-12-11" }));
  assert.equal(whole.actualLabel, undefined);
  assert.match(whole.footnote, /The quarter actual is the sum of its months/);
});

test("screens with period buttons send their period; FCSDS sends the date basis and only a chosen range", async () => {
  const respond = async () => Response.json(fixture.indicators);
  const paramsAt = async (pathname, filters) => {
    globalThis.__testLocation = { pathname };
    let params;
    await withRequests(respond, async (_request, store) => { params = hookResult(useProgrammeIndicators, store).context.params; }, filters);
    return params;
  };
  try {
    assert.deepEqual(await paramsAt("/beneficiaries", INITIAL_FILTERS), {});
    const last7 = await paramsAt("/beneficiaries", { ...INITIAL_FILTERS, period: "Last 7 days" });
    assert.deepEqual(Object.keys(last7).sort(), ["from", "to"]);
    assert.deepEqual(await paramsAt("/fcsds", INITIAL_FILTERS), { dateBasis: "registration" });
    // A period picked on another screen does not leak into a screen that has no period buttons.
    assert.deepEqual(await paramsAt("/fcsds", { ...INITIAL_FILTERS, period: "Last 7 days", dateBasis: "screening" }), { dateBasis: "screening" });
    assert.deepEqual(await paramsAt("/fcsds", { ...INITIAL_FILTERS, period: "Custom", from: "2026-10-01", to: "2026-11-30" }), { from: "2026-10-01", to: "2026-11-30", dateBasis: "registration" });
  } finally { globalThis.__testLocation = { pathname: "/beneficiaries" }; }
});

test("Needs action shows the live counts and marks everything the follow-up API does not send as unavailable", () => {
  const model = needsActionModel(parseFollowup(fixture.followup));
  const byId = Object.fromEntries(model.queues.map((queue) => [queue.id, queue]));
  assert.deepEqual(model.queues.map((queue) => [queue.id, queue.count]), [
    ["diagnosed-not-on-treatment", null], ["rr-mdr-not-started", 1612], ["naat-pending", 2847], ["followup-overdue", null],
  ]);
  assert.equal(byId["naat-pending"].over14Days, null);
  assert.deepEqual([byId["naat-pending"].ageing, byId["naat-pending"].rows], [[], []]);
  assert.match(byId["naat-pending"].unavailable, /on the Beneficiaries page/);
  assert.equal(byId["naat-pending"].href, "/beneficiaries?outcome=noNaat");
  // No due dates exist in the database, so this queue is never filled and never holds the badge back.
  assert.deepEqual([byId["followup-overdue"].untracked, byId["followup-overdue"].count], [true, null]);
  assert.match(byId["followup-overdue"].unavailable, /Not tracked/);
  assert.match(byId["rr-mdr-not-started"].rule, /4\.1 less 5\.0/);
  assert.equal(byId["diagnosed-not-on-treatment"].unavailable, "Not available from the API yet.");
  const panels = Object.fromEntries(model.supportingLists.map((panel) => [panel.id, panel]));
  assert.match(panels["sputum-not-collected"].subtitle, /104 people in all/);
  assert.match(panels["cxr-not-done"].subtitle, /624 people in all/);
  assert.match(panels["sputum-not-collected"].unavailable, /split is not available/);
  assert.match(panels["block-team-followup"].unavailable, /split is not available/);
  for (const id of ["teams-not-synced", "mopup-candidates"]) assert.equal(panels[id].unavailable, "Not available from the API yet.");
  assert.deepEqual(model.teamBacklog, []);
  // The cards render without placeholders leaking as text.
  for (const queue of model.queues) assert.doesNotMatch(renderToStaticMarkup(createElement(QueueCard, { queue })), /NaN|Infinity|undefined|null/);
});

test("Needs action fills waiting bands, people and areas once the API sends them, and drops incomplete rows", () => {
  const person = (extra = {}) => ({ beneficiaryId: "281000001", name: "B•••• T•••", age: 41, sex: "Female", village: "Hiroli", team: "GDC-B1 Block Team", since: "2026-09-08", waitingDays: 79, detail: "Bact", ...extra });
  const raw = {
    lists: [
      { key: "noTx", label: "x", count: 66, over14Days: 20, ageing: { "0-7": 31, "8-14": 12, "15-30": 4, "31+": 19 }, rows: [person(), person({ name: undefined }), person({ beneficiaryId: "2", age: null, sex: null })] },
      { key: "noSputum", label: "x", count: 104 },
    ],
    ageingBuckets: ["0-7", "8-14", "15-30", "31+"],
    byDistrict: [{ districtId: 7, districtName: "Prn", noSputum: 97, noCxr: 4, total: 101 }, { districtId: 8, districtName: "Ndb", noSputum: 100 }, { districtId: 9 }, { districtName: "no id", noSputum: 5 }],
    teamBacklog: [{ teamId: 403, teamName: "Van 1", noTx: 10, total: 30 }, { teamId: 404, teamName: "Van 2", noTx: 25, total: 12 }],
    reportingAsOf: "2026-12-10 17:01:00",
  };
  const model = needsActionModel(parseFollowup(raw));
  const queue = model.queues[0];
  assert.deepEqual([queue.count, queue.over14Days, queue.unavailable], [66, 20, undefined]);
  assert.deepEqual(queue.ageing.map((band) => [band.label, band.count]), [["0–7 d", 31], ["8–14 d", 12], ["15–30 d", 4], ["31+ d", 19]]);
  assert.deepEqual(queue.rows.map((row) => [row.beneficiaryId, row.since, row.sex, row.age]), [["281000001", "8 Sep", "F", 41], ["2", "8 Sep", null, null]]);
  const html = renderToStaticMarkup(createElement(QueueCard, { queue }));
  assert.match(html, /281000001 · 41 F/);
  assert.doesNotMatch(html, /NaN|Infinity|undefined|null/);
  const panels = Object.fromEntries(model.supportingLists.map((panel) => [panel.id, panel]));
  // Areas without an ID are dropped; the rest are largest first, with their share of the list.
  assert.deepEqual(panels["sputum-not-collected"].rows.map((row) => [row.name, row.context, row.value]), [["Ndb", "96%", "100"], ["Prn", "93%", "97"]]);
  assert.equal(panels["sputum-not-collected"].unavailable, undefined);
  assert.deepEqual(panels["block-team-followup"].rows.map((row) => [row.name, row.context, row.value]), [["Van 1", "10", "30"], ["Van 2", "25", "12"]]);
  assert.deepEqual(model.teamBacklog, [{ team: "Van 2", count: 25 }, { team: "Van 1", count: 10 }]);
  // Bands that are not all numbers are ignored rather than half drawn.
  assert.deepEqual(parseFollowup({ lists: [{ key: "a", label: "a", count: 1, ageing: { "0-7": 1 } }], ageingBuckets: ["0-7", "8-14"] }).lists[0].ageing, null);
  assert.throws(() => parseFollowup({ lists: [{ key: "a", label: "a", count: 1 }, { key: "a", label: "a", count: 2 }] }), /unique keys/);
});

test("needs action model names the explanation each queue and panel reads", () => {
  const model = needsActionModel(parseFollowup(fixture.followup));
  assert.deepEqual(model.queues.map((queue) => queue.key), ["noTx", "noDrtbTx", "noNaat", "followupOverdue"]);
  const scopes = Object.fromEntries(model.supportingLists.map((list) => [list.id, list.explainScope]));
  assert.equal(scopes["block-team-followup"], "teamBacklog");
  assert.equal(scopes["sputum-not-collected"], "byDistrict");
  assert.equal(scopes["teams-not-synced"], undefined);
});

test("mop-up panel is filled from the camps API's mopUpVillages", () => {
  const camps = { camps: [], summary: { total: 0, conducted: 0, ongoing: 0, villages: 0, teams: 0, people: 0 }, sync: {}, period: {}, mopUpVillages: [
    { villageId: 1, villageName: "Beta", enumerated: 10, screened: 6, coverage: 60 },
    { villageId: 5443, villageName: "Abhali", enumerated: 8, screened: 0, coverage: 0 },
    { villageName: "No id", coverage: 1 },
  ] };
  const parsed = parseCamps(camps);
  assert.deepEqual(parsed.mopUpVillages.map((village) => village.name), ["Beta", "Abhali"]);
  assert.equal(parseCamps({ ...camps, mopUpVillages: undefined }).mopUpVillages, null);
  const panel = (list) => needsActionModel(parseFollowup(fixture.followup), list && { ...parsed, mopUpVillages: list }).supportingLists.find((entry) => entry.id === "mopup-candidates");
  assert.deepEqual(panel(parsed.mopUpVillages).rows.map((row) => [row.name, row.context, row.value]), [["Abhali", "0 of 8", "0%"], ["Beta", "6 of 10", "60%"]]);
  assert.deepEqual(panel(parsed.mopUpVillages).rows.map((row) => row.key), ["5443", "1"]);
  assert.match(panel(null).unavailable, /Not available/);
  assert.match(panel([]).unavailable, /No finished villages/);
  // Counts the API leaves out stay unavailable; an explicit 0 (Abhali above) is kept.
  const [missing] = parseCamps({ ...camps, mopUpVillages: [{ villageId: 7, villageName: "Gamma", coverage: 20 }] }).mopUpVillages;
  assert.deepEqual([missing.screened, missing.enumerated], [null, null]);
  assert.deepEqual(panel([missing]).rows.map((row) => row.context), ["— of —"]);
});

test("stale block teams are named from the camps list", () => {
  const base = { camps: [{ id: "403-1", status: "CONDUCTED", statusLabel: "Conducted", villageId: 1, teamId: 403, teamName: "Van 1", districtId: 151, districtName: "Raichur", people: 1, sync: { teamLastSyncAt: "2026-11-30T13:32:54" } }], summary: { total: 1, conducted: 1, ongoing: 0, villages: 1, teams: 1, people: 1 }, period: {}, sync: {} };
  const model = (sync) => needsActionModel(parseFollowup(fixture.followup), parseCamps({ ...base, sync })).supportingLists.find((entry) => entry.id === "teams-not-synced");
  assert.equal(parseCamps(base).sync.staleTeamIds, null);
  const stale = model({ staleTeamIds: [403, 999], staleHours: 24 });
  assert.deepEqual(stale.rows.map((row) => [row.key, row.name, row.context, row.value]), [["999", "Team 999", "—", "Never"], ["403", "Van 1", "Raichur", "30 Nov, 13:32"]]);
  assert.match(model({ staleTeamIds: [] }).unavailable, /Every block team has synced within 24 h/);
  assert.match(model({}).unavailable, /Not available/);
});

test("the Needs action query (and so the tab badge) does not depend on the route it is read from", async () => {
  const { useProgrammeNeedsAction } = await import("../src/features/needs-action/useProgrammeNeedsAction.ts");
  const paramsAt = async (pathname) => {
    globalThis.__testLocation = { pathname };
    let params;
    await withRequests(allResponse, async (_request, store) => { params = hookResult(useProgrammeNeedsAction, store).context.params; });
    return params;
  };
  try {
    const onOverview = await paramsAt("/overview");
    assert.deepEqual(onOverview, { dateBasis: "registration" });
    assert.deepEqual(await paramsAt("/beneficiaries"), onOverview);
    assert.deepEqual(await paramsAt("/needs-action"), onOverview);
  } finally { globalThis.__testLocation = { pathname: "/beneficiaries" }; }
});

test("a failed camps request is reported while the work queues still load", async () => {
  const { useProgrammeNeedsAction } = await import("../src/features/needs-action/useProgrammeNeedsAction.ts");
  const ours = { params: { dateBasis: "registration" }, sessionKey: "user-a" };
  await withRequests(async (request) => new URL(request.url).pathname === "/api/camps"
    ? Response.json({ error: "unavailable" }, { status: 500 }) : allResponse(request), async (request, store) => {
    await request("getFollowup", ours);
    await request("getCamps", ours);
    const result = hookResult(useProgrammeNeedsAction, store);
    assert.ok(result.data, "the queues load without camps");
    assert.match(result.partialError, /500/);
  });
});

test("a loaded record stays on screen when a later refresh of it fails", async () => {
  const { useProgrammeProfile } = await import("../src/features/profile/useProgrammeProfile.ts");
  const { beneficiaryApi } = await import("../src/lib/api/endpoints/beneficiaryApi.ts");
  const args = { id: "7", sessionKey: "user-a" };
  let healthy = true;
  await withRequests(async () => healthy ? Response.json({ id: 7, name: "A" }) : Response.json({ error: "down" }, { status: 500 }), async (_request, store) => {
    const first = store.dispatch(beneficiaryApi.endpoints.getBeneficiaryProfile.initiate(args));
    await first;
    healthy = false;
    await store.dispatch(beneficiaryApi.endpoints.getBeneficiaryProfile.initiate(args, { forceRefetch: true }));
    const result = hookResult(() => useProgrammeProfile("7"), store);
    first.unsubscribe();
    assert.equal(result.status, "succeeded");
    assert.ok(result.data);
    assert.match(result.error, /500/);
  });
});
