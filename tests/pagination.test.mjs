import test from "node:test";
import assert from "node:assert/strict";

process.env.TBMJA_TEST_NAVIGATION = "true";

const { renderToStaticMarkup } = await import("react-dom/server");
const { createElement } = await import("react");
const { Pager } = await import("../src/components/ui/Pager.tsx");
const { Paginated } = await import("../src/components/ui/Paginated.tsx");
const { DataTable } = await import("../src/components/panels/DataTable.tsx");
const { pageCount } = await import("../src/lib/hooks/usePageState.ts");

const rows = (n) => Array.from({ length: n }, (_, i) => ({ id: String(i + 1) }));
const list = (items, pageSize) => renderToStaticMarkup(createElement(Paginated, { items, pageSize, resetKey: "t", noun: "villages" }, (shown) => createElement("ul", null, shown.map((row) => createElement("li", { key: row.id }, `row-${row.id}`)))));

test("pages needed: an empty list still has one page, and a partial last page counts", () => {
  assert.equal(pageCount(0, 10), 1);
  assert.equal(pageCount(10, 10), 1);
  assert.equal(pageCount(11, 10), 2);
  assert.equal(pageCount(25, 10), 3);
});

test("Paginated draws the first page only, with the range and a disabled Previous", () => {
  const html = list(rows(25), 10);
  assert.equal((html.match(/<li>/g) ?? []).length, 10);
  assert.match(html, /row-1</);
  assert.match(html, /row-10</);
  assert.doesNotMatch(html, /row-11</);
  assert.match(html, /Showing 1–10 of 25 villages/);
  assert.match(html, /Page 1 of 3/);
  assert.match(html, /<button[^>]*disabled=""[^>]*>Previous<\/button>/);
  assert.doesNotMatch(html, /<button[^>]*disabled=""[^>]*>Next<\/button>/);
});

test("no footer when everything fits on one page", () => {
  const html = list(rows(10), 10);
  assert.equal((html.match(/<li>/g) ?? []).length, 10);
  assert.doesNotMatch(html, /Pagination|Previous|Next/);
});

test("Pager shows the last page's short range and disables Next there", () => {
  const html = renderToStaticMarkup(createElement(Pager, { page: 2, pages: 3, total: 25, pageSize: 10, noun: "people", onPage() {} }));
  assert.match(html, /Showing 21–25 of 25 people/);
  assert.match(html, /Page 3 of 3/);
  assert.match(html, /<button[^>]*disabled=""[^>]*>Next<\/button>/);
  assert.doesNotMatch(html, /<button[^>]*disabled=""[^>]*>Previous<\/button>/);
});

test("Pager without a total (server paging) shows just the page and the buttons", () => {
  const html = renderToStaticMarkup(createElement(Pager, { page: 0, pages: 4, onPage() {} }));
  assert.doesNotMatch(html, /Showing/);
  assert.match(html, /Page 1 of 4/);
  assert.equal(renderToStaticMarkup(createElement(Pager, { page: 0, pages: 1, onPage() {} })), "");
});

test("DataTable pages its rows only when asked to", () => {
  const columns = [{ key: "id", header: "ID", render: (row) => row.id }];
  const table = (extra) => renderToStaticMarkup(createElement(DataTable, { columns, rows: rows(40), rowKey: (row) => row.id, ...extra }));
  assert.equal((table({}).match(/<tr/g) ?? []).length, 41);
  const paged = table({ pageSize: 15, resetKey: "level" });
  assert.equal((paged.match(/<tr/g) ?? []).length, 16);
  assert.match(paged, /Page 1 of 3/);
});

test("Needs action keeps every mop-up village (no top-10 cut) and says when the API counted more than it listed", async () => {
  const { needsActionModel } = await import("../src/features/needs-action/needsActionModel.ts");
  const followup = { lists: [], byDistrict: null, teamBacklog: null, reportingAsOf: null };
  const villages = Array.from({ length: 25 }, (_, i) => ({ id: String(i), name: `V${i}`, enumerated: 100, screened: i, coverage: i }));
  const panel = (summary) => needsActionModel(followup, { camps: [], sync: { staleTeamIds: [], staleHours: 24 }, mopUpVillages: villages, summary })
    .supportingLists.find((entry) => entry.id === "mopup-candidates");
  assert.equal(panel({ mopUp: 25 }).rows.length, 25);
  assert.equal(panel({ mopUp: 25 }).rows[0].name, "V0");
  assert.match(panel({ mopUp: 25 }).subtitle, /25 villages$/);
  assert.match(panel({ mopUp: 40 }).subtitle, /25 villages listed of 40$/);
});

test("a CSV export waits up to two minutes, while ordinary requests keep the 15-second limit", async () => {
  const { validatedCsv } = await import("../src/lib/api/queryFn.ts");
  const { API_TIMEOUT_MS, API_EXPORT_TIMEOUT_MS } = await import("../src/lib/api/config.ts");
  assert.equal(API_TIMEOUT_MS, 15_000);
  assert.equal(API_EXPORT_TIMEOUT_MS, 120_000);
  let sent;
  const request = async (args) => {
    sent = args;
    return { data: "ID\n1", meta: { response: new Response("", { headers: { "Content-Type": "text/csv" } }) } };
  };
  const result = await validatedCsv("/api/x", () => ({}))({}, null, null, request);
  assert.equal(result.data, "ID\n1");
  assert.equal(sent.timeout, 120_000);
  assert.equal(sent.params.format, "csv");
});
