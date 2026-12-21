import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import * as fixture from "./fixtures/login.mjs";

process.env.TBMJA_TEST_NAVIGATION = "true";
// The Fleet address is a per-environment setting.
process.env.NEXT_PUBLIC_FLEET_URL = "https://stoptb.piramalswasthya.org/fleet-api/";
globalThis.window = {};
const { resolveAccess, canAccess, screenForPath, pick, SCREENS } = await import("../src/lib/access/access.ts");
const { ACCESS_CONFIG } = await import("../src/lib/access/accessConfig.ts");
const { DEMO_ACCOUNTS } = await import("../src/lib/api/authApi.ts");
const { sessionFromLogin } = await import("../src/features/auth/loginSession.ts");
const { parseLogin } = await import("../src/lib/api/adapters/authAdapter.ts");
const { AppHeader } = await import("../src/components/layout/AppHeader.tsx");
const { AppSidebar } = await import("../src/components/layout/AppSidebar.tsx");

const config = (over = {}) => ({ ...ACCESS_CONFIG, ...over });
const response = fixture.login.data;

test("pick walks wildcards and indexes, and gives nothing for missing keys", () => {
  assert.deepEqual(pick(response, "previlegeObj.*.roles.*.RoleName"), ["Counsellor", "Nurse", "Counsellor"]);
  assert.deepEqual(pick(response, "previlegeObj.0.stateID"), [2]);
  assert.deepEqual(pick(response, "previlegeObj.0.nope.deeper"), []);
  assert.deepEqual(pick(response, "facilityData.location.district"), [""]);
});

test("with the shipped config nothing is guessed: no role, national scope, every screen open", () => {
  assert.deepEqual(resolveAccess(response), { role: null, scope: { level: "national" } });
  const user = sessionFromLogin(parseLogin(fixture.login));
  for (const screen of SCREENS) assert.equal(canAccess(user, screen), true);
});

test("a mapped role limits the screens, and a table edit is all it takes to change them", () => {
  const cfg = config({
    roleMap: { Nurse: "DISTRICT_ADMIN", Counsellor: "VILLAGE_USER" },
    screensByRole: { ...ACCESS_CONFIG.screensByRole, DISTRICT_ADMIN: ["overview", "villages"], VILLAGE_USER: ["beneficiaries"] },
  });
  const grant = resolveAccess(response, cfg);
  assert.equal(grant.role, "DISTRICT_ADMIN");                              // priority beats response order
  assert.deepEqual(grant.permissions, ["beneficiaries", "overview", "villages"]);
  assert.equal(canAccess(grant, "overview", cfg), true);
  assert.equal(canAccess(grant, "fcsds", cfg), false);
});

test("the service's own screen list wins over the role table, and unknown names are ignored", () => {
  const cfg = config({
    roleMap: { Nurse: "DISTRICT_ADMIN" }, response: { ...ACCESS_CONFIG.response, permissions: "grants.*.name" },
    screenNames: { Home: "overview", Reports: "fcsds" },
  });
  const grant = resolveAccess({ ...response, grants: [{ name: "Home" }, { name: "Reports" }, { name: "Unheard" }] }, cfg);
  assert.deepEqual(grant.permissions, ["overview", "fcsds"]);
  // No list sent for this user: the role table applies.
  assert.equal(resolveAccess(response, cfg).permissions.length, SCREENS.length);
});

test("scope ids come from the configured paths, translated by idMap, with the narrowest one setting the level", () => {
  const cfg = config({ response: { ...ACCESS_CONFIG.response, scope: { state: "previlegeObj.0.stateID", district: "location.district" } }, idMap: { state: { 2: "AP" } } });
  assert.deepEqual(resolveAccess(response, cfg).scope, { level: "state", state: "AP" });
  assert.deepEqual(resolveAccess({ ...response, location: { district: 14 } }, cfg).scope, { level: "district", state: "AP", district: "14" });
  assert.deepEqual(resolveAccess({ previlegeObj: [{ stateID: 99 }] }, cfg).scope, { level: "national" });   // unmapped id is not used
});

test("inherited object keys never count as a role, id or screen", () => {
  const cfg = config({ roleMap: {}, response: { ...ACCESS_CONFIG.response, roles: "r" } });
  assert.equal(resolveAccess({ r: ["constructor", "__proto__", "toString"] }, cfg).role, null);
});

test("unmapped users follow the config's fail mode; screenForPath resolves URLs", () => {
  assert.equal(canAccess({ role: null }, "overview", config({ unmapped: "deny" })), false);
  assert.equal(canAccess({ role: null }, "overview"), true);
  assert.equal(screenForPath("/beneficiaries/123"), "beneficiaries");
  assert.equal(screenForPath("/login"), null);
});

test("every demo account keeps every screen, so demo behaviour does not change", () => {
  for (const account of DEMO_ACCOUNTS) for (const screen of SCREENS) assert.equal(canAccess(account, screen), true);
});

test("the menu hides pages the session cannot open and leaves the rest as they were", () => {
  const props = { dataRefreshedAt: "now", teamsNotSynced: null, totalTeams: null, needsActionBadge: 0 };
  const render = (session) => renderToStaticMarkup(createElement(AppHeader, { ...props, session }));
  const open = render(DEMO_ACCOUNTS[2]);
  const limited = render({ ...DEMO_ACCOUNTS[2], permissions: ["overview"] });
  assert.match(open, /FCSDS report/);
  assert.doesNotMatch(limited, /FCSDS report/);
  assert.match(limited, /Overview/);
});

test("the menu lists the other modules: Fleet opens its console in a new tab; Inventory, Micro Planning and Admin & masters are inactive placeholders", () => {
  const props = { dataRefreshedAt: "now", teamsNotSynced: null, totalTeams: null, needsActionBadge: 0 };
  const session = DEMO_ACCOUNTS[2];
  const menu = (extra = {}) => renderToStaticMarkup(createElement(AppHeader, { ...props, session, ...extra })) + renderToStaticMarkup(createElement(AppSidebar, { session, ...extra }));
  const html = menu();
  for (const name of ["Inventory", "Micro Planning", "Fleet", "Admin &amp; masters"]) assert.match(html, new RegExp(name));
  assert.match(html, /<a href="https:\/\/stoptb\.piramalswasthya\.org\/fleet-api\/" target="_blank" rel="noopener noreferrer"[^>]*>/);
  // Placeholders are not links; only the dashboard pages, the assistant and Fleet are.
  assert.equal((html.match(/aria-disabled="true"/g) ?? []).length, 3);
  assert.equal((html.match(/<a href=/g) ?? []).length, 1 + 8 + 1);
  // Roles can hide them like any page.
  const limited = menu({ session: { ...session, permissions: ["overview"] } });
  assert.doesNotMatch(limited, /Fleet|Inventory/);
});

test("the header lists the dashboard pages and the side menu the other modules, each with the label and Soon marker", () => {
  const session = DEMO_ACCOUNTS[2];
  const header = renderToStaticMarkup(createElement(AppHeader, { dataRefreshedAt: "14 Dec", teamsNotSynced: 2, totalTeams: 9, needsActionBadge: 3, session }));
  const side = renderToStaticMarkup(createElement(AppSidebar, { session }));
  assert.match(header, /Overview[\s\S]*Teams &amp; data/);
  assert.match(header, /Data refreshed 14 Dec[\s\S]*2 of 9 block teams not synced/);
  assert.doesNotMatch(header, /Fleet|Inventory|Micro Planning|Admin &amp; masters/);
  assert.match(side, /Operations &amp; admin/);
  for (const name of ["Fleet", "Inventory", "Micro Planning", "Admin &amp; masters"]) assert.match(side, new RegExp(name));
  assert.equal((side.match(/Soon<\/span>/g) ?? []).length, 3);
  assert.doesNotMatch(side, /Overview|Villages/);
  // The assistant opens in place from the side menu, not from the header tabs.
  assert.match(side, /<a [^>]*href="\/assistant"[^>]*>[\s\S]*Ask the Assistant/);
  assert.doesNotMatch(header, /Ask the Assistant/);
  // With every module hidden the side menu is not drawn at all.
  assert.equal(renderToStaticMarkup(createElement(AppSidebar, { session: { ...session, permissions: ["overview"] } })), "");
});
