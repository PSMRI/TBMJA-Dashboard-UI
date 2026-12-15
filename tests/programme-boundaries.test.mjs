import test from "node:test";
import assert from "node:assert/strict";
import { configureStore } from "@reduxjs/toolkit";
import { createElement } from "react";
import { Provider } from "react-redux";
import { renderToStaticMarkup } from "react-dom/server";
import { INITIAL_FILTERS } from "../src/types/filters.ts";
import filtersReducer, {
  setState, setDistrict, setBlock, setPhi, setVillage, setTeam, setCampStatus,
} from "../src/store/slices/filtersSlice.ts";
import { apiErrorMessage } from "../src/lib/api/errors.ts";

// Hooks read the filter profile of the current screen; these tests run on one that keeps the default filters.
process.env.TBMJA_TEST_NAVIGATION = "true";
globalThis.__testLocation = { pathname: "/beneficiaries" };
// Another module must remain able to query when geography uses demo data.
process.env.NEXT_PUBLIC_FILTERS_SOURCE = "demo";
const { useProgrammeQuery } = await import("../src/lib/hooks/useProgrammeQuery.ts");
const { USE_API_FILTERS } = await import("../src/lib/programme/config.ts");

function readQuery({ filters = INITIAL_FILTERS, session = { userId: "user-a" }, options } = {}) {
  const store = configureStore({ reducer: {
    filters: () => filters,
    auth: () => ({ session }),
  } });
  let query;
  function Probe() { query = useProgrammeQuery(options); return null; }
  renderToStaticMarkup(createElement(Provider, { store }, createElement(Probe)));
  return query;
}

test("request readiness is chosen by each feature independently of geography mode", () => {
  assert.equal(USE_API_FILTERS, false);
  assert.equal(readQuery().skip, false);
  assert.equal(readQuery({ options: { enabled: true } }).skip, false);
  assert.equal(readQuery({ options: { enabled: false } }).skip, true);
  assert.deepEqual(readQuery().context, { params: {}, sessionKey: "user-a" });
});

test("missing sessions and invalid filters still prevent requests", () => {
  assert.equal(readQuery({ session: null }).skip, true);
  const query = readQuery({ filters: { ...INITIAL_FILTERS, period: "Custom", from: "2026-12-09", to: "2026-12-01" } });
  assert.equal(query.skip, true);
  assert.match(query.validationError, /on or before/);
});

const selected = {
  ...INITIAL_FILTERS, state: "5", district: "151", block: "1352", phi: "165126", village: "6677", team: "403",
  period: "Custom", from: "2026-09-01", to: "2026-11-30", campStatus: "Conducted",
};

test("geography actions preserve ancestor selections, sibling branches and unrelated filters", () => {
  const cases = [
    [setState, "state", ["district", "block", "phi", "village", "team"]],
    [setDistrict, "district", ["block", "phi", "village", "team"]],
    [setBlock, "block", ["phi", "village", "team"]],
    [setPhi, "phi", ["village"]],
    [setVillage, "village", []],
    [setTeam, "team", []],
  ];
  for (const [action, field, cleared] of cases) {
    const expected = { ...selected, [field]: "new-id" };
    for (const child of cleared) expected[child] = INITIAL_FILTERS[child];
    assert.deepEqual(filtersReducer(selected, action("new-id")), expected);
  }
  assert.deepEqual(filtersReducer(selected, setCampStatus("Planned")), {
    ...selected, campStatus: "Planned", village: INITIAL_FILTERS.village,
  });
});

test("shared errors apply to any feature and response format", () => {
  assert.match(apiErrorMessage({ status: 401, data: {} }), /authentication/i);
  assert.doesNotMatch(apiErrorMessage({ status: 401, data: {} }), /pending/i);
  assert.match(apiErrorMessage({ status: 403, data: {} }), /resource/);
  assert.doesNotMatch(apiErrorMessage({ status: 403, data: {} }), /locations/);
  assert.match(apiErrorMessage({ status: "PARSING_ERROR", originalStatus: 200, data: "", error: "parse" }), /format/);
});
