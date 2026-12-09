import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { Provider } from "react-redux";
import { renderToStaticMarkup } from "react-dom/server";
import * as fixture from "./fixtures/camps-dashboard.mjs";
import { INITIAL_FILTERS } from "../src/types/filters.ts";
import { parseCamps, parseVillageCamp } from "../src/lib/api/adapters/campsAdapter.ts";
import { parseAnalysis, parseCoverage, parseIndicators, parseMatrix, parseOutcomes, parseUnscreened, parseWeekly } from "../src/lib/api/adapters/dashboardAdapter.ts";
import { campsModel } from "../src/features/villages/campsModel.ts";
import { matrixModel } from "../src/features/matrix/matrixModel.ts";
import { dashboardModel } from "../src/features/overview/dashboardModel.ts";
import { indicatorsModel } from "../src/features/fcsds/indicatorsModel.ts";
import { CampSummary } from "../src/features/villages/CampSummary.tsx";

process.env.NEXT_PUBLIC_API_BASE_URL = "https://java.test";
process.env.NEXT_PUBLIC_DASHBOARD_SOURCE = "api";
process.env.NEXT_PUBLIC_CAMPS_SOURCE = "api";
process.env.NEXT_PUBLIC_FILTERS_SOURCE = "api";
process.env.TBMJA_TEST_NAVIGATION = "true";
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
  const outsideQuarter = indicatorsModel(parseIndicators(fixture.indicators));
  assert.equal(outsideQuarter.sections[0].indicators[0].actual, null);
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
