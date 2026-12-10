import test from "node:test";
import assert from "node:assert/strict";
import { configureStore } from "@reduxjs/toolkit";
import * as fixture from "./fixtures/camps-dashboard.mjs";

process.env.NEXT_PUBLIC_API_BASE_URL = "https://java.test";
const { parseExplanation, pickExplanation } = await import("../src/lib/api/adapters/explanationAdapter.ts");
const { campsApi } = await import("../src/lib/api/endpoints/campsApi.ts");
const { baseApi } = await import("../src/lib/api/baseApi.ts");
const { dashboardApi } = await import("../src/lib/api/endpoints/dashboardApi.ts");
const { filtersApi } = await import("../src/lib/api/endpoints/filtersApi.ts");

const explanation = {
  summary: "Counts unique individuals who reached each milestone.",
  formula: "Stage % = Stage count ÷ Prior milestone × 100",
  source: "TBMJA_Cascade_KPI",
  metrics: [{ id: "presumptive", label: "Presumptive TB", numerator: "Presumptive", denominator: "Screened", rounding: " 1 decimal " }],
};

test("parseExplanation keeps plain text, trims it and nulls missing fields", () => {
  const parsed = parseExplanation(explanation);
  assert.equal(parsed.summary, explanation.summary);
  assert.equal(parsed.source, "TBMJA_Cascade_KPI");
  assert.equal(parsed.metrics[0].rounding, "1 decimal");
  assert.equal(parsed.metrics[0].zeroDenominator, null);
});

test("parseExplanation is lenient: malformed help is dropped, never thrown", () => {
  for (const bad of [undefined, null, "text", 5, [], {}, { summary: "  " }, { summary: 4 }]) assert.equal(parseExplanation(bad), undefined);
  const partial = parseExplanation({ summary: "ok", metrics: [null, { id: "x" }, { label: "Kept" }, "nope"] });
  assert.deepEqual(partial.metrics.map((m) => m.label), ["Kept"]);
  assert.equal(partial.metrics[0].id, "Kept");
  assert.deepEqual(parseExplanation({ summary: "ok", metrics: "not a list" }).metrics, []);
});

test("endpoints attach a valid explanation and leave data untouched when absent or invalid", async () => {
  const originalFetch = globalThis.fetch;
  const store = configureStore({
    reducer: { [baseApi.reducerPath]: baseApi.reducer },
    middleware: (getDefault) => getDefault().concat(baseApi.middleware),
  });
  const context = { params: {}, sessionKey: "u" };
  try {
    globalThis.fetch = async () => Response.json({ ...fixture.outcomes, explanation });
    const withHelp = await store.dispatch(dashboardApi.endpoints.getOutcomes.initiate(context, { forceRefetch: true })).unwrap();
    assert.equal(withHelp.explanation.summary, explanation.summary);
    assert.equal(withHelp.screened, fixture.outcomes.screened);

    globalThis.fetch = async () => Response.json(fixture.outcomes);
    const plain = await store.dispatch(dashboardApi.endpoints.getOutcomes.initiate(context, { forceRefetch: true })).unwrap();
    assert.equal("explanation" in plain, false);

    globalThis.fetch = async () => Response.json({ ...fixture.outcomes, explanation: { summary: 42 } });
    const invalid = await store.dispatch(dashboardApi.endpoints.getOutcomes.initiate(context, { forceRefetch: true })).unwrap();
    assert.equal("explanation" in invalid, false);

    // Array results (suggestions) are never given an explanation key.
    globalThis.fetch = async () => Response.json({ options: [], explanation });
    const list = await store.dispatch(filtersApi.endpoints.suggestGeography.initiate(context, { forceRefetch: true })).unwrap();
    assert.equal(Array.isArray(list), true);
    assert.equal("explanation" in list, false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

// Shape copied from the live /api/dashboard/analysis response: one explanation covers several charts.
const analysisExplanation = {
  summary: "Pie charts and insight cards for the selected area and dates.",
  formula: "Slice share = Slice count ÷ Sum of the pie's slices × 100",
  source: "Logic and Formulas (TB cascade indicators)",
  metrics: [
    { id: "cover.Screened", label: "Screening coverage: Screened", meaning: "Registered people who were screened.", recordsCounted: "Unique registered people", formula: null, numerator: null, denominator: null, dateRule: "Last 30 days if no dates", filterRules: "Selected area", eligibility: null, rounding: "Whole number; no rounding.", missingValues: null, zeroDenominator: null },
    { id: "sex.Male", label: "Screened by sex: Male", meaning: "Screened people recorded as male.", rounding: "Whole number; no rounding.", formula: null },
    { id: "sex.Female", label: "Screened by sex: Female", meaning: "Screened people recorded as female." },
    { id: "Population coverage", label: "Population coverage", formula: "Screened ÷ Registered × 100", zeroDenominator: "Returned as null (shown as —), not 0." },
  ],
};

test("a real analysis explanation parses, keeping null fields and dotted metric ids", () => {
  const parsed = parseExplanation(analysisExplanation);
  assert.equal(parsed.metrics.length, 4);
  assert.equal(parsed.metrics[0].id, "cover.Screened");
  assert.equal(parsed.metrics[0].formula, null);
  assert.equal(parsed.source, "Logic and Formulas (TB cascade indicators)");
});

test("pickExplanation limits a shared explanation to one chart and never shows another chart's text", () => {
  const parsed = parseExplanation(analysisExplanation);
  assert.equal(pickExplanation(parsed), parsed);
  assert.equal(pickExplanation(undefined, "sex"), undefined);
  assert.deepEqual(pickExplanation(parsed, "sex").metrics.map((m) => m.id), ["sex.Male", "sex.Female"]);
  assert.equal(pickExplanation(parsed, "sex").summary, parsed.summary);
  assert.equal(pickExplanation(parsed, "path"), undefined);
  assert.equal(pickExplanation(parsed, "Population coverage"), undefined, "scope matches the `<chart>.` prefix only");
});

test("every endpoint that shows an info icon passes the API explanation through and is readable from the cache", async () => {
  const originalFetch = globalThis.fetch;
  const store = configureStore({
    reducer: { [baseApi.reducerPath]: baseApi.reducer },
    middleware: (getDefault) => getDefault().concat(baseApi.middleware),
  });
  const context = { params: {}, sessionKey: "u" };
  const cases = [
    [dashboardApi.endpoints.getOutcomes, fixture.outcomes], [dashboardApi.endpoints.getWeekly, fixture.weekly],
    [dashboardApi.endpoints.getAnalysis, fixture.analysis], [dashboardApi.endpoints.getMatrix, fixture.matrix],
    [dashboardApi.endpoints.getUnscreened, fixture.unscreened], [dashboardApi.endpoints.getIndicators, fixture.indicators],
    [campsApi.endpoints.getCamps, fixture.camps],
  ];
  try {
    for (const [endpoint, response] of cases) {
      globalThis.fetch = async () => Response.json({ ...response, explanation: analysisExplanation });
      const data = await store.dispatch(endpoint.initiate(context, { forceRefetch: true })).unwrap();
      assert.equal(data.explanation.metrics.length, 4, endpoint.name ?? "endpoint");
      // The same selector the chart hook uses, built from the same request key.
      assert.equal(endpoint.select(context)(store.getState()).data.explanation.summary, analysisExplanation.summary);
      // Existing data is untouched: identical to the same response fetched without an explanation.
      globalThis.fetch = async () => Response.json(response);
      const plain = await store.dispatch(endpoint.initiate(context, { forceRefetch: true })).unwrap();
      const { explanation, ...rest } = data;
      void explanation;
      assert.deepEqual(rest, plain);
    }
  } finally {
    globalThis.fetch = originalFetch;
  }
});
