import test from "node:test";
import assert from "node:assert/strict";
import { configureStore } from "@reduxjs/toolkit";
import filtersReducer from "../src/store/slices/filtersSlice.ts";
import { parseBeneficiaries } from "../src/lib/api/adapters/beneficiariesAdapter.ts";
import { beneficiariesModel, statusTone } from "../src/features/beneficiaries/beneficiariesModel.ts";

process.env.NEXT_PUBLIC_API_BASE_URL = "https://java.test";
const { beneficiaryApi, beneficiaryParams } = await import("../src/lib/api/endpoints/beneficiaryApi.ts");

// The documented list rows (names already masked by the server), plus the optional extras the backend will add.
const documented = { rows: [
  { id: 31582, name: "ON•• TE••", ageSex: "41 yrs · Female", age: 41, sex: "FEMALE", village: "Advi Khanapur (6677)", villageId: 6677, screeningDate: "2026-11-30", cxr: "Done", tn: "Not indicated", status: "No TB" },
  { id: 31581, name: "ON•• TE••", ageSex: "44 yrs · Male", age: 44, sex: "MALE", village: "Advi Khanapur (6677)", villageId: 6677, screeningDate: null, cxr: "—", tn: "—", status: "Not screened" },
] };
const extras = { total: 8961, page: 0, pages: 180, chips: [{ id: "workup", label: "Everyone referred for work-up", count: 8961 }, { id: "tb-detected", label: "TB detected", count: 505 }, { label: "No id", count: 3 }],
  rows: [{ id: 281220000, name: "S••••• N•••", age: 16, sex: "Male", village: "Penpur", tu: "NDB-B1 TU", blockTeam: "NDB-B1 Block Team", workupDate: "2026-11-25", screeningResult: "Symptomatic", status: "Diagnosed, not on treatment" }] };

test("the documented list parses; columns the API does not send read as dashes, never invented", () => {
  const model = beneficiariesModel(parseBeneficiaries(documented));
  assert.equal(model.total, 2);
  assert.deepEqual(model.chips, []);
  const row = model.rows[0];
  assert.deepEqual([row.beneficiaryId, row.maskedName, row.age, row.sex, row.tu, row.blockTeam, row.workupDate, row.screeningResult, row.status],
    ["31582", "ON•• TE••", 41, "Female", "—", "—", "30 Nov", "—", "No TB"]);
  assert.equal(row.statusTone, "neutral");
  // The date comes from `screeningDate`; a person with none reads as a dash.
  assert.equal(model.rows[1].workupDate, "—");
});

test("the TB unit and screening date use the API's current names, and the earlier names still work", () => {
  const read = (extra) => beneficiariesModel(parseBeneficiaries({ rows: [{ id: 1, village: "A", status: "x", ...extra }] })).rows[0];
  assert.deepEqual([read({ tbUnit: "Unit A", blockTeam: "Van 1", screeningDate: "2026-11-30" })].map((r) => [r.tu, r.blockTeam, r.workupDate]), [["Unit A", "Van 1", "30 Nov"]]);
  assert.deepEqual([read({ tu: "Unit B", workupDate: "2026-11-25" })].map((r) => [r.tu, r.workupDate]), [["Unit B", "25 Nov"]]);
  assert.equal(read({ tbUnit: "Unit A", tu: "Old", screeningDate: "2026-11-30", workupDate: "2026-11-25" }).tu, "Unit A");
  assert.equal(read({ tbUnit: "Unit A", screeningDate: "2026-11-30", workupDate: "2026-11-25" }).workupDate, "30 Nov");
});

test("a follow-up list is requested with its outcome, and the export carries the same one", () => {
  const query = { params: { state: "5" }, sessionKey: "u", q: "", view: null };
  assert.deepEqual(beneficiaryParams({ ...query, outcome: "noTx" }), { state: "5", outcome: "noTx" });
  assert.deepEqual(beneficiaryParams({ ...query, outcome: null }), { state: "5" });
  assert.deepEqual(beneficiaryParams(query), { state: "5" });
});

test("the extended list brings total, paging, chips and the missing columns; malformed chips are dropped", () => {
  const list = parseBeneficiaries(extras);
  assert.deepEqual([list.total, list.page, list.pages, list.chips.length], [8961, 0, 180, 2]);
  const row = beneficiariesModel(list).rows[0];
  assert.deepEqual([row.tu, row.blockTeam, row.workupDate, row.screeningResult, row.statusTone], ["NDB-B1 TU", "NDB-B1 Block Team", "25 Nov", "Symptomatic", "bad"]);
});

test("status colours read 'not on treatment' before 'on treatment' and leave unknown wording neutral", () => {
  assert.deepEqual(["Diagnosed, not on treatment", "On treatment", "Follow-up overdue", "Presumptive TB", "TB confirmed (Microbiologically)", "OK", "Something new"].map(statusTone),
    ["bad", "ok", "warn", "warn", "bad", "neutral", "neutral"]);
});

test("a person without an ID, or the same ID twice, is rejected", () => {
  assert.throws(() => parseBeneficiaries({ rows: [{ village: "A", status: "x" }] }), /needs an ID/);
  assert.throws(() => parseBeneficiaries({ rows: [{ id: 1, village: "A" }, { id: 1, village: "B" }] }), /duplicate/);
  assert.throws(() => parseBeneficiaries({}), /rows/);
});

async function withMockFetch(fetcher, run) {
  const original = globalThis.fetch;
  const store = configureStore({ reducer: { [beneficiaryApi.reducerPath]: beneficiaryApi.reducer, filters: filtersReducer, auth: () => ({ session: { userId: "demo" } }) },
    middleware: (getDefault) => getDefault().concat(beneficiaryApi.middleware) });
  globalThis.fetch = fetcher;
  try { await run((endpoint, args) => store.dispatch(endpoint.initiate(args))); }
  finally { store.dispatch(beneficiaryApi.util.resetApiState()); globalThis.fetch = original; }
}
const base = { params: { district: "151", from: "2026-09-01", to: "2026-11-30" }, sessionKey: "demo", q: "", view: null, page: 0 };

test("the list sends the shared filters, the page, and search/chip only when they are set", async () => {
  const seen = [];
  await withMockFetch(async (request) => { seen.push(new URL(request.url)); return Response.json(documented); }, async (initiate) => {
    await initiate(beneficiaryApi.endpoints.getBeneficiaries, base).unwrap();
    await initiate(beneficiaryApi.endpoints.getBeneficiaries, { ...base, q: "Penpur", view: "tb-detected", page: 2 }).unwrap();
  });
  assert.equal(seen[0].pathname, "/api/beneficiaries");
  assert.deepEqual([seen[0].searchParams.get("district"), seen[0].searchParams.get("page"), seen[0].searchParams.has("q"), seen[0].searchParams.has("view")], ["151", "0", false, false]);
  assert.deepEqual([seen[1].searchParams.get("q"), seen[1].searchParams.get("view"), seen[1].searchParams.get("page")], ["Penpur", "tb-detected", "2"]);
});

test("the CSV export keeps the same search and chip, drops paging, and refuses non-CSV answers", async () => {
  await withMockFetch(async (request) => {
    const url = new URL(request.url);
    assert.deepEqual([url.searchParams.get("format"), url.searchParams.get("q"), url.searchParams.get("view"), url.searchParams.has("page")], ["csv", "Penpur", "tb-detected", false]);
    assert.equal(request.headers.get("Accept"), "text/csv");
    return new Response("id,status\n1,No TB", { headers: { "Content-Type": "text/csv" } });
  }, async (initiate) => {
    const exportArgs = Object.fromEntries(Object.entries(base).filter(([key]) => key !== "page"));
    assert.match(await initiate(beneficiaryApi.endpoints.exportBeneficiaries, { ...exportArgs, q: "Penpur", view: "tb-detected" }).unwrap(), /^id,status/);
  });
  await withMockFetch(async () => new Response("<html></html>", { headers: { "Content-Type": "text/html" } }), async (initiate) => {
    const exportArgs = Object.fromEntries(Object.entries(base).filter(([key]) => key !== "page"));
    assert.equal((await initiate(beneficiaryApi.endpoints.exportBeneficiaries, exportArgs)).error.status, "CUSTOM_ERROR");
  });
});

// The live response: 18-digit IDs that a JavaScript number cannot hold exactly.
const liveText = `{"rows":[
 {"id":105100000000031582,"name":"ON•• TE••","ageSex":"41 yrs · Female","age":41,"sex":"FEMALE","village":"Yapalguda","villageId":323898,"screeningDate":"2026-11-30","cxr":"—","tn":"—","status":"Not screened"},
 {"id":105000000000031582,"name":"ON•• TE••","ageSex":"41 yrs · Female","age":41,"sex":"FEMALE","village":"Gompalli (Z)","villageId":110263,"screeningDate":"2026-11-30","cxr":"—","tn":"—","status":"Not screened"}
],"page":0,"size":20,"total":1019424,"pages":50972,"offset":0,"hasMore":true}`;

test("long IDs stay exact through the list request, and paging comes from the live fields", async () => {
  await withMockFetch(async () => new Response(liveText, { headers: { "Content-Type": "application/json" } }), async (initiate) => {
    const list = await initiate(beneficiaryApi.endpoints.getBeneficiaries, base).unwrap();
    assert.deepEqual(list.rows.map((r) => r.id), ["105100000000031582", "105000000000031582"]);
    assert.deepEqual([list.total, list.pages, list.page], [1019424, 50972, 0]);
    const model = beneficiariesModel(list);
    assert.deepEqual([model.total, model.rows[1].village, model.rows[1].workupDate], [1019424, "Gompalli (Z)", "30 Nov"]);
  });
});

test("an ID that arrives already rounded is refused rather than used", () => {
  assert.throws(() => parseBeneficiaries({ rows: [{ id: 105100000000031582, village: "A" }] }), /must send it as text/);
});

test("a profile opened with a long ID is requested and matched exactly", async () => {
  const text = `{"id":105100000000031582,"name":"ON•• TE••","sub":"105100000000031582 · Yapalguda","status":"Not screened","identity":[["Age / sex","41 yrs · Female"]],"household":[{"id":105100000000031583,"name":"X","rel":"Wife","age":"30 yrs · Female","screened":"No"}]}`;
  let path;
  await withMockFetch(async (request) => { path = new URL(request.url).pathname; return new Response(text, { headers: { "Content-Type": "application/json" } }); }, async (initiate) => {
    const result = await initiate(beneficiaryApi.endpoints.getBeneficiaryProfile, { id: "105100000000031582", sessionKey: "u" }).unwrap();
    assert.equal(result.id, "105100000000031582");
    assert.equal(result.contacts[0].id, "105100000000031583");
  });
  assert.equal(path, "/api/dashboard/beneficiary/105100000000031582");
});
