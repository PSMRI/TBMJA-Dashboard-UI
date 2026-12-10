import test from "node:test";
import assert from "node:assert/strict";
import { configureStore } from "@reduxjs/toolkit";
import * as fixture from "./fixtures/camps-dashboard.mjs";

// Synthetic test credentials only. Never load or print the local JWT here.
process.env.NEXT_PUBLIC_API_BASE_URL = "https://java.test";
process.env.NEXT_PUBLIC_API_JWT_TOKEN = "temporary-test-token";
process.env.NEXT_PUBLIC_NGROK_SKIP_WARNING = "true";
process.env.NEXT_PUBLIC_LIVE_OUTCOMES_ENABLED = "true";
const { getApiToken, setApiToken } = await import("../src/lib/api/authToken.ts");
const { apiHeaders } = await import("../src/lib/api/headers.ts");
const { baseApi } = await import("../src/lib/api/baseApi.ts");
const { filtersApi } = await import("../src/lib/api/endpoints/filtersApi.ts");
const { geographyApi } = await import("../src/lib/api/endpoints/geographyApi.ts");
const { campsApi } = await import("../src/lib/api/endpoints/campsApi.ts");
const { dashboardApi } = await import("../src/lib/api/endpoints/dashboardApi.ts");
const { apiGet } = await import("../src/lib/api/client.ts");
const { fetchLiveOutcomes } = await import("../src/lib/api/live.ts");

test("SSR never uses a browser token or accepts a shared login token", () => {
  assert.equal(getApiToken(), null);
  assert.equal(apiHeaders().has("Jwttoken"), false);
  assert.throws(() => setApiToken("server-token"), /browser/);
});

test("all endpoint modules reuse the token header; login replacement and clearing apply to legacy requests too", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.window = {};
  const store = configureStore({
    reducer: { [baseApi.reducerPath]: baseApi.reducer },
    middleware: (getDefault) => getDefault().concat(baseApi.middleware),
  });
  const subscriptions = [];
  const context = { params: { village: "6677" }, sessionKey: "test-user" };
  const cases = [
    [filtersApi.endpoints.getFilters, context, { applied: {}, names: {}, period: {}, options: { states: [] } }],
    [filtersApi.endpoints.suggestGeography, context, { options: [] }],
    [geographyApi.endpoints.getGeography, context, { levels: [] }],
    [geographyApi.endpoints.getGeographyList, { ...context, level: "village", status: "all", page: 1, pageSize: 50 }, { level: "village", rows: [], count: 0, paging: { page: 1, pages: 0, hasMore: false } }],
    [geographyApi.endpoints.getAdminGeography, context, { states: [] }],
    [campsApi.endpoints.getCamps, context, fixture.camps],
    [campsApi.endpoints.getVillageSummary, context, fixture.villageSummary],
    ...[
      ["getIndicators", fixture.indicators], ["getOutcomes", fixture.outcomes], ["getMatrix", fixture.matrix],
      ["getUnscreened", fixture.unscreened], ["getRegistrations", fixture.registrations],
      ["getHouseholds", fixture.households], ["getCoverage", fixture.coverage],
      ["getWeekly", fixture.weekly], ["getAnalysis", fixture.analysis],
    ].map(([name, response]) => [dashboardApi.endpoints[name], context, response]),
  ];
  try {
    assert.equal(getApiToken(), "temporary-test-token");
    for (const [endpoint, args, response] of cases) {
      globalThis.fetch = async (request) => {
        assert.equal(request.headers.get("Jwttoken"), "temporary-test-token");
        assert.equal(request.headers.has("Authorization"), false);
        return Response.json(response);
      };
      const subscription = store.dispatch(endpoint.initiate(args));
      subscriptions.push(subscription);
      await subscription.unwrap();
    }

    globalThis.fetch = async (request) => {
      assert.equal(request.headers.get("Jwttoken"), "temporary-test-token");
      assert.equal(request.headers.get("Accept"), "text/csv");
      return new Response("ID,Name\n", { headers: { "Content-Type": "text/csv" } });
    };
    const exportRequest = store.dispatch(geographyApi.endpoints.exportGeography.initiate({ ...context, level: "village", status: "all" }));
    await exportRequest.unwrap();
    exportRequest.reset();

    // The next request reads the new token without editing endpoints or rebuilding.
    setApiToken(" login-response-token ");
    globalThis.fetch = async (request, options) => {
      const headers = request instanceof Request ? request.headers : new Headers(options.headers);
      assert.equal(headers.get("Jwttoken"), "login-response-token");
      return Response.json(fixture.outcomes);
    };
    const replacement = store.dispatch(dashboardApi.endpoints.getOutcomes.initiate(context, { forceRefetch: true }));
    subscriptions.push(replacement);
    await replacement.unwrap();
    assert.equal((await apiGet("/api/dashboard/outcomes")).screened, 7970);
    assert.equal((await fetchLiveOutcomes()).status.state, "live");

    setApiToken(null);
    assert.equal(getApiToken(), null);
    assert.equal(apiHeaders().has("Jwttoken"), false);
    assert.equal(apiHeaders({ Accept: "text/csv" }).get("Accept"), "text/csv");
  } finally {
    subscriptions.forEach((subscription) => subscription.unsubscribe());
    store.dispatch(baseApi.util.resetApiState());
    globalThis.fetch = originalFetch;
    delete globalThis.window;
  }
});
