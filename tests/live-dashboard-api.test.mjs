import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import * as live from "./fixtures/live-dashboard.mjs";
import * as sample from "./fixtures/camps-dashboard.mjs";
import { INITIAL_FILTERS } from "../src/types/filters.ts";
import { parseCamps, parseVillageCamp } from "../src/lib/api/adapters/campsAdapter.ts";
import { parseBreakdown, parseFollowup, parseIndicators, parseOutcomes, parseWeekly } from "../src/lib/api/adapters/dashboardAdapter.ts";
import { campsModel, villageSummaryModel } from "../src/features/villages/campsModel.ts";
import { dashboardModel } from "../src/features/overview/dashboardModel.ts";
import { needsActionBadge, needsActionModel } from "../src/features/needs-action/needsActionModel.ts";
import { cascadeModel } from "../src/features/cascade/cascadeModel.ts";
import { profileModel } from "../src/features/profile/profileModel.ts";
import { parseBeneficiaryProfile } from "../src/lib/api/adapters/beneficiaryProfileAdapter.ts";
import { QueueCard } from "../src/components/panels/QueueCard.tsx";
import { CampSummary } from "../src/features/villages/CampSummary.tsx";

const overview = (extra = {}, sources = {}) => dashboardModel(parseOutcomes({ ...live.outcomes, ...extra }), INITIAL_FILTERS, sources);

test("weekly: the current names win, the earlier names still work, and the extra series are optional", () => {
  const weekly = parseWeekly(live.weekly);
  assert.equal(weekly.weekly.length, 8);
  // `d` says 2026-11-15 for this week but `date` is the Monday, so `date` is the one used.
  assert.equal(weekly.weekly[4].date, "2026-11-09");
  assert.deepEqual(weekly.weekly[5], { date: "2026-11-16", screened: 4729, cxr: 3169, presumptive: 2756, tbDetected: 1768, treated: 52 });
  const older = parseWeekly({ weekly: [{ d: "2026-11-02", main: 10 }] });
  assert.deepEqual(older.weekly, [{ date: "2026-11-02", screened: 10, cxr: null, presumptive: null, tbDetected: null, treated: null }]);
});

test("weekly feeds the chart, every KPI trend and the weekly cases; a series with a gap is left out whole", () => {
  const data = overview({}, { weekly: parseWeekly(live.weekly) });
  assert.deepEqual(data.weekly.slice(5, 6), [{ week: "2026-11-16", screened: 4729, cxr: 3169, presumptive: 2756 }]);
  assert.deepEqual(data.kpis.map((kpi) => kpi.trend.length), [8, 8, 8, 8, 8, 0]);
  assert.deepEqual(data.kpis[3].trend.slice(-3), [1768, 1091, 0]);
  assert.equal(data.weeklyCases.length, 8);
  assert.deepEqual(data.weeklyCases[6], { week: "2026-11-23", detected: 1091, treated: 260 });
  const gap = structuredClone(live.weekly);
  delete gap.weekly[2].cxr;
  const partial = overview({}, { weekly: parseWeekly(gap) });
  assert.deepEqual([partial.kpis[1].trend, partial.kpis[0].trend.length], [[], 8]);
  assert.equal(partial.weekly[2].cxr, null);
  // The older weekly shape still draws only the screened line.
  const legacy = overview({}, { weekly: parseWeekly(sample.weekly) });
  assert.ok(legacy.weekly.every((point) => point.cxr === null && point.presumptive === null));
  assert.deepEqual([legacy.kpis[1].trend, legacy.weeklyCases], [[], []]);
});

test("how TB was found: drug-sensitive and resistant add up to the detected cases, and clinical stays out until it exists", () => {
  const outcomes = parseOutcomes(live.outcomes);
  assert.deepEqual(outcomes.tbFound, { bacteriologicallyConfirmed: 3067, rifampicinResistant: 1872, drugSensitive: 1195, clinicallyDiagnosed: null });
  const ring = dashboardModel(outcomes, INITIAL_FILTERS).howTbWasFound;
  assert.deepEqual(ring.map((slice) => [slice.label, slice.value]), [["Drug-sensitive TB", 1195], ["Rifampicin resistant (DR-TB)", 1872]]);
  assert.equal(ring.reduce((sum, slice) => sum + slice.value, 0), outcomes.tbDetected);
  const withClinical = overview({ tbFound: { ...live.outcomes.tbFound, clinicallyDiagnosed: 40 } }).howTbWasFound;
  assert.deepEqual(withClinical.map((slice) => slice.value), [1195, 1872, 40]);
  const without = overview({ tbFound: { ...live.outcomes.tbFound, drugSensitive: undefined } }).howTbWasFound;
  assert.ok(without.length === 3 && without.every((slice) => slice.value === null));
});

test("camps: the mop-up count, the stale-team count and the last visit come through; absent keys stay null", () => {
  const camps = parseCamps(live.camps);
  assert.deepEqual([camps.summary.mopUp, camps.summary.mopUpThreshold, camps.sync.staleTeams], [1019, 85, 0]);
  const data = overview({}, { camps });
  assert.equal(data.actionTiles.find((tile) => tile.id === "mop-up").count, 1019);
  assert.equal(data.staleTeams, 0);
  const bare = parseCamps(sample.camps);
  assert.deepEqual([bare.summary.mopUp, bare.sync.staleTeams], [null, null]);
  assert.deepEqual([overview({}, { camps: bare }).staleTeams, overview().actionTiles.find((tile) => tile.id === "mop-up").count], [null, null]);
  const summary = parseVillageCamp(live.villageSummary);
  assert.equal(summary.camp.lastVisitDate, "2026-11-30");
});

test("village summary shows the last visit only while the camp is running", () => {
  const running = structuredClone(live.villageSummary);
  Object.assign(running.camp, { status: "ONGOING", statusLabel: "Ongoing", endDate: null });
  const html = (raw) => renderToStaticMarkup(createElement(CampSummary, { summary: villageSummaryModel(parseVillageCamp(raw)) }));
  assert.match(html(running), /In progress/);
  assert.match(html(running), /Last visit 2026-11-30/);
  assert.doesNotMatch(html(live.villageSummary), /Last visit/);
});

test("breakdown: a village without a name keeps its ID, and the mop-up flag and totals are read", () => {
  const breakdown = parseBreakdown(live.breakdown);
  assert.equal(breakdown.rows.length, 3);
  assert.equal(breakdown.rows[1].name, breakdown.rows[1].id);
  assert.deepEqual([breakdown.rows[0].mopUpRequired, breakdown.mopUpThreshold], [true, 85]);
  assert.deepEqual([breakdown.totals.enumerated, breakdown.totals.screened, breakdown.totals.coverage], [1018007, 8257, 0.8]);
  const bare = parseBreakdown({ level: "state", rows: [{ id: 1, name: "A", screened: 1, enumerated: 2, presumptive: 0, detected: 0, treated: 0, coverage: 50, yieldPerLakh: null }] });
  assert.deepEqual([bare.rows[0].mopUpRequired, bare.totals, bare.mopUpThreshold], [null, null, null]);
});

test("villages: coverage, screened and the mop-up flag come from the village breakdown, matched by ID", () => {
  const camps = parseCamps(live.camps);
  const [first, second] = camps.camps;
  const rows = parseBreakdown(live.breakdown).rows;
  const areas = { ...parseBreakdown(live.breakdown), rows: [{ ...rows[0], id: first.selection.village }, { ...rows[2], id: second.selection.village, mopUpRequired: false, coverage: 90 }] };
  const stillRunning = { ...camps, camps: [first, { ...second, status: "ONGOING", statusLabel: "Ongoing" }] };
  const data = campsModel(camps, INITIAL_FILTERS, undefined, areas);
  const byId = Object.fromEntries(data.rows.map((row) => [row.id, row]));
  assert.deepEqual([byId[first.selection.village].screened, byId[first.selection.village].coverage, byId[first.selection.village].mopUpRequired], [rows[0].screened, rows[0].coverage, true]);
  assert.equal(byId[second.selection.village].mopUpRequired, false);
  // A camp that is still running does not need a mop-up round yet, whatever its coverage.
  const running = campsModel(stillRunning, INITIAL_FILTERS, undefined, { ...areas, rows: [areas.rows[0], { ...areas.rows[1], mopUpRequired: true }] });
  assert.equal(running.rows.find((row) => row.id === second.selection.village).mopUpRequired, false);
  assert.deepEqual([data.totals.screened, data.totals.enumerated, data.totals.coverage], [8257, 1018007, 0.8]);
  // Without the breakdown the page reads as before: no totals, and a village with no figures stays unknown.
  const alone = campsModel(camps, INITIAL_FILTERS);
  assert.deepEqual([alone.totals.screened, alone.totals.coverage, alone.rows[0].mopUpRequired, alone.rows[0].coverage], [null, null, null, null]);
});

test("indicators: registered people by sex, age and month, and sputum collected per month", () => {
  const data = parseIndicators(live.indicators);
  assert.deepEqual(data.enumerated.total, 75411);
  assert.deepEqual(data.enumerated.bySex, { M: 39240, F: 36119, T: 52, U: 0 });
  assert.deepEqual(data.enumerated.byAge, { Y: 2078, O: 73333, U: 0 });
  assert.deepEqual(data.enumerated.monthly, { "2026-11": 75411, "2026-12": 0 });
  assert.deepEqual(data.sputumCollectedMonthly, { "2026-11": 6237, "2026-12": 0 });
  assert.equal(data.indicators.find((indicator) => indicator.code === "1.0").breakdown[0].enumerated, 39240);
  const bare = parseIndicators(sample.indicators);
  assert.deepEqual([bare.enumerated, bare.sputumCollectedMonthly], [undefined, undefined]);
});

test("cascade: sex and age rows carry registered people, and the months carry enumerated and sputum", () => {
  const model = cascadeModel(parseOutcomes(live.outcomes), { indicators: parseIndicators(live.indicators) });
  assert.deepEqual(model.bySex.map((row) => [row.group, row.enumerated, row.screened]), [["Male", 39240, 5144], ["Female", 36119, 3065]]);
  assert.deepEqual(model.byAge.map((row) => [row.group, row.enumerated]), [["0–15 years", 2078], ["16 years and above", 73333]]);
  assert.equal(model.byAge[0].coverage, 1454 / 2078 * 100);
  assert.deepEqual(model.monthlyProgress.map((row) => [row.month, row.enumerated, row.sputumCollected]), [["Nov 2026", 75411, 6237], ["Dec 2026", 0, 0]]);
  // Without the new keys the panels read as before.
  const before = cascadeModel(parseOutcomes(live.outcomes), { indicators: parseIndicators(sample.indicators) });
  assert.ok(before.byAge.every((row) => row.enumerated === null));
});

test("Needs action from the real follow-up response", () => {
  const data = parseFollowup(live.followup);
  assert.equal(data.lists.length, 5);
  assert.deepEqual(data.lists[0].ageing, [{ label: "0-7", count: 0 }, { label: "8-14", count: 0 }, { label: "15-30", count: 104 }, { label: "31+", count: 0 }]);
  assert.deepEqual([data.byDistrict.length, data.byDistrict[0].counts.noSputum], [3, 6]);
  // People with no team recorded arrive without a name; they stay in the list under a plain label.
  assert.deepEqual(data.teamBacklog.map((team) => team.name), ["Van 1", "Koraput Team I", "Team not recorded", "Sahebganj Van I"]);
  const model = needsActionModel(data);
  assert.deepEqual(model.queues.map((queue) => [queue.id, queue.count]), [
    ["diagnosed-not-on-treatment", 2755], ["rr-mdr-not-started", 1612], ["naat-pending", 2639], ["followup-overdue", null],
  ]);
  const [noTx] = model.queues;
  assert.deepEqual(noTx.ageing.map((band) => band.label), ["0–7 d", "8–14 d", "15–30 d", "31+ d"]);
  assert.equal(noTx.href, "/beneficiaries?outcome=noTx");
  assert.equal(needsActionBadge(model.queues), 2755 + 1612 + 2639);
  assert.deepEqual(model.teamBacklog, [{ team: "Van 1", count: 1923 }, { team: "Koraput Team I", count: 832 }]);
  const teamPanel = model.supportingLists.find((panel) => panel.id === "block-team-followup");
  assert.deepEqual(teamPanel.rows.map((row) => [row.name, row.value]), [["Van 1", "5,762"], ["Koraput Team I", "1,611"], ["Team not recorded", "52"], ["Sahebganj Van I", "52"]]);
  const html = renderToStaticMarkup(createElement(QueueCard, { queue: noTx }));
  assert.match(html, /href="\/beneficiaries\?outcome=noTx"/);
  assert.match(html, /All 2,755/);
  assert.doesNotMatch(html, /Download CSV|NaN|undefined/);
  assert.match(renderToStaticMarkup(createElement(QueueCard, { queue: model.queues[3] })), /Not tracked/);
});

test("Needs action without the split (a camp status is chosen) says so instead of showing empty panels", () => {
  const raw = { ...structuredClone(live.followup), byDistrict: null, teamBacklog: null };
  const data = parseFollowup(raw);
  assert.deepEqual([data.byDistrict, data.teamBacklog], [null, null]);
  const model = needsActionModel(data);
  const panels = Object.fromEntries(model.supportingLists.map((panel) => [panel.id, panel]));
  for (const id of ["sputum-not-collected", "cxr-not-done", "block-team-followup"]) assert.match(panels[id].unavailable, /not available for this selection/);
  assert.deepEqual(model.teamBacklog, []);
});

test("the tab badge waits for every tracked queue and ignores the one that can never have a count", () => {
  const queue = (count, extra = {}) => ({ id: "q", title: "q", subtitle: "", severity: "bad", count, over14Days: null, ageing: [], detailHeader: "", rows: [], sources: [], ...extra });
  assert.equal(needsActionBadge([queue(5), queue(7), queue(null, { untracked: true })]), 12);
  assert.equal(needsActionBadge([queue(5), queue(null)]), 0);
  assert.equal(needsActionBadge([queue(null, { untracked: true })]), 0);
  assert.equal(needsActionBadge([]), 0);
});

test("the profile shows the role of the user who captured the record", () => {
  const raw = { id: "1", name: "A", sub: "1 · V", status: "No TB", identity: [], vitals: [], symptoms: [], risks: [], cxr: { facts: [] }, sputum: { facts: [] }, culture: { facts: [] },
    clinical: [], wgs: null, other: [], treatment: [], householdInfo: [], household: [], vital: [], audit: [["Captured by", "kamnurse1"], ["Captured by role", "Nurse"]] };
  assert.equal(profileModel(parseBeneficiaryProfile(raw)).provenance.role, "Nurse");
  assert.equal(profileModel(parseBeneficiaryProfile({ ...raw, audit: [["Captured by", "kamnurse1"]] })).provenance.role, "—");
});
