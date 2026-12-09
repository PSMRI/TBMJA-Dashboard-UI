import test from "node:test";
import assert from "node:assert/strict";
import { configureStore } from "@reduxjs/toolkit";
import { INITIAL_FILTERS } from "../src/types/filters.ts";
import { dateParams, reportingDay, toApiFilterParams } from "../src/lib/programme/queryParams.ts";
import { parseFiltersResponse } from "../src/lib/api/adapters/filtersAdapter.ts";
import { apiErrorMessage } from "../src/lib/api/errors.ts";

// Fixed test origin. No request in this suite contacts a real backend.
process.env.NEXT_PUBLIC_API_BASE_URL = "https://java.test";
process.env.NEXT_PUBLIC_NGROK_SKIP_WARNING = "true";
const { filtersApi } = await import("../src/lib/api/endpoints/filtersApi.ts");

// Contract fixture, not a captured live response: the PDF truncates option lists.
function response() {
  return {
    applied: { state: "5", district: "151", tu: "1352", facility: "165126", village: "6677", team: "" },
    names: { state: "Karnataka", district: "Raichur", tu: "DEODURGA 1", facility: "AMRUTHA CHILD CARE CENTRE", village: "Advi Khanapur", team: null },
    period: { from: "2026-09-01", to: "2026-11-30", defaultRange: false, campStatus: [] },
    dataAsOf: { at: "2026-11-30T13:32:54" },
    options: {
      states: [{ id: 5, name: "Karnataka" }], districts: [{ id: 151, name: "Raichur" }],
      tus: [{ id: 1352, name: "DEODURGA 1" }],
      facilities: [{ id: 165126, name: "AMRUTHA CHILD CARE CENTRE" }],
      villages: [{ id: 6677, name: "Advi Khanapur" }], teams: [],
    },
  };
}

test("query mapper uses Java IDs/names and omits All labels", () => {
  assert.deepEqual(toApiFilterParams(INITIAL_FILTERS), {});
  assert.deepEqual(toApiFilterParams({
    ...INITIAL_FILTERS, state: "5", district: "151", block: "1352", phi: "165126",
    village: "6677", team: "403", campStatus: "Not conducted", period: "Custom",
    from: "2026-09-01", to: "2026-11-30",
  }), {
    from: "2026-09-01", to: "2026-11-30", state: "5", district: "151", tu: "1352",
    facility: "165126", village: "6677", team: "403", campStatus: "NOT_CONDUCTED",
  });
});

test("date presets use real inclusive dates, including leap years and India's reporting day", () => {
  assert.equal(reportingDay(new Date("2026-12-07T20:00:00Z")), "2026-12-08");
  assert.deepEqual(dateParams({ period: "Last 7 days" }, "2024-03-01"), { from: "2024-02-24", to: "2024-03-01" });
  assert.deepEqual(dateParams({ period: "This month" }, "2026-12-08"), { from: "2026-12-01", to: "2026-12-08" });
  assert.deepEqual(dateParams({ period: "Since launch" }, "2026-12-08", "2026-08-17"), { from: "2026-08-17", to: "2026-12-08" });
  assert.deepEqual(dateParams({ period: "This cycle" }), {});
});

test("invalid/incomplete ranges are rejected instead of sending misleading requests", () => {
  assert.throws(() => dateParams({ period: "Custom", from: "2026-02-30", to: "2026-03-01" }), /valid/);
  assert.throws(() => dateParams({ period: "Custom", from: "2026-12-08", to: "2026-12-01" }), /before/);
  assert.throws(() => dateParams({ period: "Custom" }), /valid/);
  assert.throws(() => dateParams({ period: "Since launch" }), /programme start/);
});

test("adapter normalizes Java geography and retains server-resolved selections", () => {
  const data = parseFiltersResponse(response());
  assert.deepEqual(data.options.phis, [{ id: "165126", name: "AMRUTHA CHILD CARE CENTRE" }]);
  assert.equal(data.applied.block, "1352");
  assert.equal(data.applied.phi, "165126");
  assert.equal(data.applied.team, INITIAL_FILTERS.team);
  assert.equal(data.names.block, "DEODURGA 1");
  assert.equal(data.period.from, "2026-09-01");
  assert.equal(data.dataAsOf, "2026-11-30T13:32:54");
});

test("adapter supports explicit top-level lists and valid empty results", () => {
  const raw = response();
  const { options, ...rest } = raw;
  assert.equal(parseFiltersResponse({ ...rest, ...options }).options.states[0].id, "5");
  assert.deepEqual(parseFiltersResponse({ ...raw, options: { states: [] } }).options.states, []);
  assert.equal(parseFiltersResponse({ ...raw, dataAsOf: null }).dataAsOf, null);
});

test("malformed contracts fail visibly instead of silently becoming empty dropdowns", () => {
  assert.throws(() => parseFiltersResponse("<html>ngrok warning</html>"), /object/);
  const raw = response();
  delete raw.options;
  assert.throws(() => parseFiltersResponse(raw), /option lists/);
  assert.throws(() => parseFiltersResponse({ ...response(), options: { states: [{ id: 5 }] } }), /id and name/);
  assert.throws(() => parseFiltersResponse({ ...response(), options: { states: [
    { id: 5, name: "First" }, { id: "5", name: "Conflicting entry" },
  ] } }), /duplicate IDs/);
});

function store() {
  return configureStore({
    reducer: { [filtersApi.reducerPath]: filtersApi.reducer },
    middleware: (getDefault) => getDefault().concat(filtersApi.middleware),
  });
}

test("RTK Query calls the configured Java endpoint once for matching subscribers", async () => {
  const originalFetch = globalThis.fetch;
  const requests = [];
  globalThis.fetch = async (request) => {
    requests.push(request);
    return Response.json(response());
  };
  const state = store();
  const args = { params: { state: "5", tu: "1352", facility: "165126" }, sessionKey: "demo-national" };
  const first = state.dispatch(filtersApi.endpoints.getFilters.initiate(args));
  const second = state.dispatch(filtersApi.endpoints.getFilters.initiate(args));
  try {
    const [a, b] = await Promise.all([first.unwrap(), second.unwrap()]);
    assert.deepEqual(a, b);
    assert.equal(requests.length, 1);
    const url = new URL(requests[0].url);
    assert.equal(url.origin, "https://java.test");
    assert.equal(url.pathname, "/api/filters");
    assert.equal(url.searchParams.get("facility"), "165126");
    assert.equal(url.searchParams.has("sessionKey"), false);
    assert.equal(requests[0].headers.get("Accept"), "application/json");
    assert.equal(requests[0].headers.get("ngrok-skip-browser-warning"), "true");
    assert.equal(requests[0].headers.has("Jwttoken"), false);
    assert.equal(requests[0].credentials, "include");
  } finally {
    first.unsubscribe(); second.unsubscribe();
    state.dispatch(filtersApi.util.resetApiState());
    globalThis.fetch = originalFetch;
  }
});

test("different session keys do not share cached filter data", async () => {
  const originalFetch = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async () => { calls++; return Response.json(response()); };
  const state = store();
  const subscriptions = [];
  try {
    for (const sessionKey of ["user-a", "user-b"]) {
      const request = state.dispatch(filtersApi.endpoints.getFilters.initiate({ params: {}, sessionKey }));
      subscriptions.push(request);
      await request.unwrap();
    }
    assert.equal(calls, 2);
  } finally {
    subscriptions.forEach((request) => request.unsubscribe());
    state.dispatch(filtersApi.util.resetApiState()); globalThis.fetch = originalFetch;
  }
});

test("401 and incompatible responses remain errors without dummy fallback", async () => {
  const originalFetch = globalThis.fetch;
  const state = store();
  const subscriptions = [];
  try {
    globalThis.fetch = async () => Response.json({ error: "unauthorized" }, { status: 401 });
    const denied = state.dispatch(filtersApi.endpoints.getFilters.initiate({ params: {}, sessionKey: "denied" }));
    subscriptions.push(denied);
    const first = await denied;
    assert.equal(first.error.status, 401);
    assert.equal(first.data, undefined);
    assert.match(apiErrorMessage(first.error), /authentication/i);

    globalThis.fetch = async () => Response.json({ unexpected: true });
    const invalid = state.dispatch(filtersApi.endpoints.getFilters.initiate({ params: {}, sessionKey: "invalid" }));
    subscriptions.push(invalid);
    const second = await invalid;
    assert.equal(second.error.status, "CUSTOM_ERROR");
    assert.equal(second.data, undefined);
  } finally {
    subscriptions.forEach((request) => request.unsubscribe());
    state.dispatch(filtersApi.util.resetApiState()); globalThis.fetch = originalFetch;
  }
});
