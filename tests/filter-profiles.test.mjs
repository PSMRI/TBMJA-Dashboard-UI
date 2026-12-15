process.env.TBMJA_TEST_NAVIGATION = "true";
import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { FilterBar } from "../src/components/layout/FilterBar.tsx";
import { filterProfileFor } from "../src/lib/programme/filterProfiles.ts";
import filtersReducer, { setDateBasis } from "../src/store/slices/filtersSlice.ts";
import { toApiFilterParams, withDateBasis } from "../src/lib/programme/queryParams.ts";
import { DATE_BASES, INITIAL_FILTERS } from "../src/types/filters.ts";

const bar = (profile, dateBasis) => renderToStaticMarkup(createElement(FilterBar, {
  controls: [], period: "This cycle", periods: profile.periods, dateBasis, campStatus: "All", campStatuses: [], allCampStatuses: "All",
  range: { visible: profile.rangeAlways, fixed: profile.rangeAlways, from: "2026-11-16", to: "2026-12-15" }, breadcrumb: ["All states"], loading: false, error: null,
  onChange() {}, onPeriodChange() {}, onCampStatusChange() {}, onRangeChange() {}, onToggleRange() {}, onReset() {},
}));

test("Needs action drops the period buttons and offers the date basis; other screens are unchanged", () => {
  const needs = filterProfileFor("/needs-action");
  const html = bar(needs, { value: "registration", options: DATE_BASES, onChange() {} });
  for (const label of ["Last 7 days", "This month", "This cycle", "Since launch"]) assert.ok(!html.includes(label), label);
  assert.ok(!html.includes("Custom"));
  assert.match(html, /value="2026-11-16"/);
  assert.match(html, /value="2026-12-15"/);
  assert.match(html, /Registration date/);
  assert.match(html, /Screening date/);
  const overview = bar(filterProfileFor("/beneficiaries"));
  for (const label of ["Last 7 days", "This month", "This cycle", "Since launch"]) assert.ok(overview.includes(label), label);
  assert.ok(!overview.includes("Filter by date"));
  assert.match(overview, /Custom/);
  assert.ok(!overview.includes("2026-11-16"));
  assert.deepEqual(filterProfileFor("/unknown"), filterProfileFor("/beneficiaries"));
  for (const path of ["/overview", "/villages", "/screening", "/needs-action", "/cascade", "/fcsds"]) assert.equal(filterProfileFor(path).dateBasis, true, path);
  assert.equal(filterProfileFor(null).dateBasis, false);
});

test("the date basis is held in the filters and only added where asked", () => {
  assert.equal(INITIAL_FILTERS.dateBasis, "registration");
  assert.equal(filtersReducer(INITIAL_FILTERS, setDateBasis("screening")).dateBasis, "screening");
  assert.equal("dateBasis" in toApiFilterParams({ ...INITIAL_FILTERS, dateBasis: "screening" }), false);
  assert.deepEqual(withDateBasis({ district: "151" }, "screening"), { district: "151", dateBasis: "screening" });
});
