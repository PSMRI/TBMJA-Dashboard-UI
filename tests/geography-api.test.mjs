import test from "node:test";
import assert from "node:assert/strict";
import { configureStore } from "@reduxjs/toolkit";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Provider } from "react-redux";
import { readFileSync } from "node:fs";
import { suggestionParams } from "../src/lib/programme/geography.ts";
import { parseSuggestions } from "../src/lib/api/adapters/filtersAdapter.ts";
import { parseGeographyList, parseGeographySummary } from "../src/lib/api/adapters/geographyAdapter.ts";
import { INITIAL_FILTERS } from "../src/types/filters.ts";
import filtersReducer, { reconcileGeography } from "../src/store/slices/filtersSlice.ts";
import { FilterBar } from "../src/components/layout/FilterBar.tsx";
import { GeographyPanel } from "../src/features/geography/GeographyPanel.tsx";

// Hooks read the filter profile of the current screen; these tests run on one that keeps the default filters.
process.env.TBMJA_TEST_NAVIGATION = "true";
globalThis.__testLocation = { pathname: "/beneficiaries" };
process.env.NEXT_PUBLIC_API_BASE_URL = "https://java.test";
process.env.NEXT_PUBLIC_FILTERS_SOURCE = "api";
const { geographyApi } = await import("../src/lib/api/endpoints/geographyApi.ts");
const { filtersApi } = await import("../src/lib/api/endpoints/filtersApi.ts");
const { useProgrammeGeography } = await import("../src/features/geography/useProgrammeGeography.ts");

// The documented geo response and the first documented list row, without truncation markers.
function summary() {
  return {
    levels: [
      { k: "state", l: "States", tot: 10, act: 1, inactive: 9 },
      { k: "district", l: "Districts", tot: 1, act: 1, inactive: 0 },
      { k: "tu", l: "Blocks / TUs", tot: 10, act: 3, inactive: 7 },
      { k: "facility", l: "PHIs", tot: 942, act: 6, inactive: 936 },
    ],
    dataAsOf: { at: "2026-11-30T13:32:54", oldestTeamSyncAt: "2026-09-09T11:16:24", teamsNeverSynced: 0 },
  };
}
function locations(page = 1) {
  return {
    level: "village", count: 8,
    paging: { page, pages: 1, pageSize: 50, hasMore: false },
    rows: [{
      id: 6677, name: "Advi Khanapur", stateId: 5, stateName: "Karnataka", districtId: 151, districtName: "Raichur",
      tuId: 1352, tuName: "DEODURGA 1", facilityId: 165126, facilityName: "AMRUTHA CHILD CARE CENTRE",
      active: true, campStatusLabel: "Conducted", campStartDate: "2026-10-29", campEndDate: "2026-11-30", screened: 4042,
      drill: { query: { state: "5", district: "151", tu: "1352", facility: "165126", village: "6677" }, href: "https://untrusted.invalid" },
    }],
  };
}
const context = { params: { district: "151", from: "2026-09-01", to: "2026-11-30" }, sessionKey: "demo-national" };
const listArgs = { ...context, level: "village", status: "active", page: 1, pageSize: 50 };

async function withMockFetch(fetcher, run) {
  const original = globalThis.fetch;
  const state = configureStore({ reducer: {
    [geographyApi.reducerPath]: geographyApi.reducer,
    filters: filtersReducer,
    auth: () => ({ session: { userId: "demo-national" } }),
  }, middleware: (getDefault) => getDefault().concat(geographyApi.middleware) });
  const subscriptions = [];
  globalThis.fetch = fetcher;
  const initiate = (endpoint, args) => {
    const request = state.dispatch(endpoint.initiate(args));
    subscriptions.push(request);
    return request;
  };
  try { await run(initiate, state); }
  finally {
    subscriptions.forEach((request) => { if (request.unsubscribe) request.unsubscribe(); if (request.reset) request.reset(); });
    state.dispatch(geographyApi.util.resetApiState());
    globalThis.fetch = original;
  }
}

test("suggestions send only the selected level's ancestors, not stale children or dates", () => {
  const params = { state: "5", district: "151", tu: "1352", facility: "165126", village: "6677", team: "403", from: "2026-09-01" };
  assert.deepEqual(suggestionParams(params, "village", " Advi "), { level: "village", q: "Advi", state: "5", district: "151", tu: "1352", facility: "165126" });
  assert.deepEqual(suggestionParams(params, "state", "Kar"), { level: "state", q: "Kar" });
  assert.deepEqual(suggestionParams(params, "team", "Van"), { level: "team", q: "Van", state: "5", district: "151", tu: "1352" });
  assert.deepEqual(parseSuggestions({ options: [{ id: "6677", name: "Advi Khanapur" }] }), [{ id: "6677", name: "Advi Khanapur" }]);
  assert.throws(() => parseSuggestions({}), /must be a list/);
});

test("geo summary keeps reported counts and synchronization metadata", () => {
  const data = parseGeographySummary(summary());
  assert.equal(data.levels[2].level, "tu");
  assert.equal(data.levels[2].total, 10);
  assert.equal(data.levels[2].active, 3);
  assert.equal(data.oldestSync, "2026-09-09T11:16:24");
  assert.equal(data.teamsNeverSynced, 0);
  assert.throws(() => parseGeographySummary({ levels: [{ k: "state", l: "States", tot: "10", act: 1, inactive: 9 }] }), /count/);
});

test("geo rows map into dashboard selections without following backend hrefs", () => {
  const data = parseGeographyList(locations());
  assert.equal(data.count, 8);
  assert.equal(data.page, 1);
  assert.equal(data.rows[0].screened, 4042);
  assert.equal(data.rows[0].selection.phi, "165126");
  assert.equal(data.rows[0].selection.village, "6677");
  const next = filtersReducer(INITIAL_FILTERS, reconcileGeography(data.rows[0].selection));
  assert.equal(next.block, "1352");
  assert.equal(next.state, "5");
  assert.equal("href" in data.rows[0], false);
  assert.throws(() => parseGeographyList({ ...locations(), paging: { page: 0, pages: 1, hasMore: false } }), /start at 1/);
});

test("geo list accepts a real empty page and preserves unknown optional measurements", () => {
  const raw = locations();
  delete raw.rows[0].screened;
  assert.equal(parseGeographyList(raw).rows[0].screened, null);
  assert.deepEqual(parseGeographyList({ ...raw, rows: [], count: 0, paging: { page: 1, pages: 0, hasMore: false } }).rows, []);
});

test("suggestion query calls the documented path and parses its options", async () => {
  let url;
  await withMockFetch(async (request) => { url = new URL(request.url); return Response.json({ options: [{ id: "6677", name: "Advi Khanapur" }] }); }, async (initiate) => {
    const data = await initiate(filtersApi.endpoints.suggestGeography, { ...context, params: { level: "village", q: "Advi", state: "5" } }).unwrap();
    assert.equal(url.pathname, "/api/filters/suggest");
    assert.equal(url.searchParams.get("q"), "Advi");
    assert.equal(data[0].id, "6677");
  });
});

test("summary query uses the shared origin, credentials and filter parameters", async () => {
  await withMockFetch(async (request) => {
    const url = new URL(request.url);
    assert.equal(url.pathname, "/api/dashboard/geo");
    assert.equal(url.searchParams.get("district"), "151");
    assert.equal(request.credentials, "include");
    assert.equal(request.headers.get("Accept"), "application/json");
    return Response.json(summary());
  }, async (initiate) => { assert.equal((await initiate(geographyApi.endpoints.getGeography, context).unwrap()).levels[0].total, 10); });
});

test("geo list uses one-based server pagination and separate cache entries per page", async () => {
  const pages = [];
  await withMockFetch(async (request) => {
    const url = new URL(request.url);
    assert.equal(url.pathname, "/api/dashboard/geo/list");
    assert.equal(url.searchParams.get("level"), "village");
    assert.equal(url.searchParams.get("status"), "active");
    assert.equal(url.searchParams.get("pageSize"), "50");
    pages.push(Number(url.searchParams.get("page")));
    return Response.json(locations(Number(url.searchParams.get("page"))));
  }, async (initiate) => {
    await initiate(geographyApi.endpoints.getGeographyList, listArgs).unwrap();
    await initiate(geographyApi.endpoints.getGeographyList, { ...listArgs, page: 2 }).unwrap();
    assert.deepEqual(pages, [1, 2]);
  });
});

test("CSV export shares level/status/scope, omits paging and returns text rather than a Blob", async () => {
  await withMockFetch(async (request) => {
    const url = new URL(request.url);
    assert.equal(url.searchParams.get("format"), "csv");
    assert.equal(url.searchParams.get("district"), "151");
    assert.equal(url.searchParams.get("status"), "active");
    assert.equal(url.searchParams.has("page"), false);
    assert.equal(url.searchParams.has("pageSize"), false);
    assert.equal(request.headers.get("Accept"), "text/csv");
    return new Response("ID,Name\n6677,Advi Khanapur", { headers: { "Content-Type": "text/csv;charset=UTF-8" } });
  }, async (initiate) => {
    const result = await initiate(geographyApi.endpoints.exportGeography, listArgs).unwrap();
    assert.equal(typeof result, "string");
    assert.match(result, /^ID,Name/);
  });
});

test("the Villages CSV asks for every village (status=total) in CSV form with the page's filters", async () => {
  await withMockFetch(async (request) => {
    const url = new URL(request.url);
    assert.equal(url.pathname.endsWith("/api/dashboard/geo/list"), true);
    assert.equal(url.searchParams.get("level"), "village");
    assert.equal(url.searchParams.get("status"), "total");
    assert.equal(url.searchParams.get("format"), "csv");
    assert.equal(url.searchParams.get("district"), "151");
    assert.equal(url.searchParams.has("page"), false);
    assert.equal(url.searchParams.has("pageSize"), false);
    return new Response("ID,Name\n1,Village", { headers: { "Content-Type": "text/csv" } });
  }, async (initiate) => {
    const result = await initiate(geographyApi.endpoints.exportGeography, { ...listArgs, level: "village", status: "total" }).unwrap();
    assert.match(result, /^ID,Name/);
  });
});

test("CSV export rejects HTML/JSON responses and does not disguise HTTP errors as files", async () => {
  await withMockFetch(async () => new Response("<html>warning</html>", { headers: { "Content-Type": "text/html" } }), async (initiate) => {
    const result = await initiate(geographyApi.endpoints.exportGeography, listArgs);
    assert.equal(result.error.status, "CUSTOM_ERROR");
  });
  await withMockFetch(async () => Response.json({ error: "denied" }, { status: 403 }), async (initiate) => {
    assert.equal((await initiate(geographyApi.endpoints.exportGeography, listArgs)).error.status, 403);
  });
});

test("admin options keep their separate endpoint and preserve the documented 404 without fallback", async () => {
  const paths = [];
  await withMockFetch(async (request) => {
    const url = new URL(request.url);
    paths.push(url.pathname);
    assert.equal(url.searchParams.get("teams"), "1");
    return Response.json({ error: "not-found" }, { status: 404 });
  }, async (initiate) => {
    const result = await initiate(geographyApi.endpoints.getAdminGeography, { ...context, params: { state: "5", teams: "1" } });
    assert.equal(result.error.status, 404);
    assert.deepEqual(paths, ["/api/access/geo-options"]);
    assert.equal(result.data, undefined);
  });
});

test("admin options success validates named option lists", async () => {
  // Success layout is a compatibility fixture: the report provides only a 404.
  await withMockFetch(async () => Response.json({ options: { states: [{ id: 5, name: "Karnataka" }], teams: [{ id: 403, name: "Van 1" }] } }), async (initiate) => {
    const result = await initiate(geographyApi.endpoints.getAdminGeography, { ...context, params: { state: "5", teams: "1" } }).unwrap();
    assert.equal(result.teams[0].id, "403");
  });
});

test("responses arriving out of order stay attached to their own filter context", async () => {
  let releaseFirst;
  const firstGate = new Promise((resolve) => { releaseFirst = resolve; });
  await withMockFetch(async (request) => {
    if (new URL(request.url).searchParams.get("state") === "5") await firstGate;
    return Response.json(summary());
  }, async (initiate, state) => {
    const older = initiate(geographyApi.endpoints.getGeography, { params: { state: "5" }, sessionKey: "same-user" });
    const newerArgs = { params: { state: "6" }, sessionKey: "same-user" };
    await initiate(geographyApi.endpoints.getGeography, newerArgs).unwrap();
    assert.equal(geographyApi.endpoints.getGeography.select(newerArgs)(state.getState()).isSuccess, true);
    releaseFirst();
    await older.unwrap();
    assert.equal(geographyApi.endpoints.getGeography.select(newerArgs)(state.getState()).originalArgs.params.state, "6");
  });
});

const originalUi = JSON.parse(readFileSync(new URL("./fixtures/original-ui.json", import.meta.url), "utf8"));
// Add non-rendered identity to the old fixture; its original HTML stays untouched.
const reachLevels = ["state", "district", "tu", "facility", "village", "team"];
const originalReachProps = {
  ...originalUi.reach.props,
  reach: originalUi.reach.props.reach.map((row, index) => ({ ...row, level: reachLevels[index] })),
};
// The period buttons every screen but Needs action offers.
const filterActions = { periods: ["Last 7 days", "This month", "This cycle", "Since launch"], onChange() {}, onPeriodChange() {}, onCampStatusChange() {}, onRangeChange() {}, onToggleRange() {}, onReset() {} };

for (const fixture of originalUi.filters) {
  test(`filter bar preserves original ${fixture.name} markup without Redux or API dependencies`, () => {
    const html = renderToStaticMarkup(createElement(FilterBar, { ...fixture.props, ...filterActions }));
    assert.equal(html, fixture.html);
    assert.doesNotMatch(html, /Search geography|Search level|Retry|Geography filters use API/);
  });
}

test("programme reach preserves the original compact strip markup", () => {
  const html = renderToStaticMarkup(createElement(GeographyPanel, originalReachProps));
  assert.equal(html, originalUi.reach.html);
  assert.doesNotMatch(html, /<article|Download CSV|Close list|Live geography/);
});

test("village interaction uses stable identity even when display labels change", () => {
  const onVillagesClick = () => {};
  const props = {
    ...originalReachProps, onVillagesClick,
    reach: [
      { level: "village", label: "Renamed locations", total: 5, active: 3, inactive: 2 },
      { level: "state", label: "Villages", total: 1, active: 1, inactive: 0 },
    ],
  };
  const rows = GeographyPanel(props).props.children[1];
  assert.equal(rows[0].props.onClick, onVillagesClick);
  assert.equal(rows[1].props.onClick, undefined);
  assert.match(renderToStaticMarkup(createElement(GeographyPanel, props)), /cursor-pointer hover:text-primary">Renamed locations/);
});

test("API reach counts match stable levels despite different labels and row order", async () => {
  await withMockFetch(async () => Response.json(summary()), async (initiate, store) => {
    await initiate(geographyApi.endpoints.getGeography, { params: {}, sessionKey: "demo-national" }).unwrap();
    const sample = {
      ...originalReachProps,
      reach: originalReachProps.reach.toReversed().map((row) => ({ ...row, label: `Renamed ${row.level}` })),
      // The live Overview model supplies the stale-team count from the camps list.
      staleTeams: 3,
    };
    let props;
    function Probe() { props = useProgrammeGeography(sample); return null; }
    renderToStaticMarkup(createElement(Provider, { store }, createElement(Probe)));
    const tu = props.reach.find((row) => row.level === "tu");
    assert.equal(tu.label, "Renamed tu");
    assert.equal(tu.total, 10);
    assert.equal(tu.active, 3);
    assert.equal(props.reach.find((row) => row.level === "facility").total, 942);
    assert.equal(props.reach.find((row) => row.level === "village").total, null);
    // The geo endpoint has no stale-team metric; the count shown is the camps list's, passed in with the Overview data.
    assert.equal(props.staleTeams, 3);
  });
});

test("API errors remain accessible without adding visible panels or fake counts", () => {
  const props = originalUi.filters[0].props;
  const filters = renderToStaticMarkup(createElement(FilterBar, { ...props, ...filterActions, error: "Server unavailable" }));
  assert.match(filters, /title="Server unavailable"/);
  assert.match(filters, /class="sr-only" role="alert"/);
  assert.doesNotMatch(filters, /Search geography|Retry/);
  const reach = renderToStaticMarkup(createElement(GeographyPanel, {
    ...originalUi.reach.props,
    reach: [{ level: "state", label: "States", total: null, active: null, inactive: null }],
    dataAsOf: "Unavailable", error: "Server unavailable",
  }));
  assert.match(reach, /Unavailable/);
  assert.match(reach, /—/);
  assert.doesNotMatch(reach, /<article|Download CSV|<section/);
});
