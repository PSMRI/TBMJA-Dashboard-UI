import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

process.env.TBMJA_TEST_NAVIGATION = "true";
globalThis.window = {};
const { createNextConfig, DEFAULT_EXPORT_BASE_PATH } = await import("../src/lib/build/nextConfig.ts");
const { profileHref } = await import("../src/lib/programme/routes.ts");
const { ProfileRoute } = await import("../src/features/profile/ProfileRoute.tsx");
const { default: Home } = await import("../src/app/page.tsx");
const { AppHeader } = await import("../src/components/layout/AppHeader.tsx");
const { DEMO_ACCOUNTS } = await import("../src/lib/api/authApi.ts");

test.afterEach(() => { delete globalThis.__testLocation; delete process.env.NEXT_OUTPUT; });

test("the normal build keeps the server defaults and the dev proxy, with no export settings", async () => {
  const config = createNextConfig({ BACKEND_PROXY_TARGET: "https://backend.test" });
  for (const key of ["output", "basePath", "trailingSlash"]) assert.equal(key in config, false);
  assert.equal((await config.rewrites()).length, 2);
  assert.deepEqual(await createNextConfig({}).rewrites(), []);
  assert.ok(config.turbopack);
});

test("NEXT_OUTPUT=export builds static files under the sub-path with trailing slashes and no rewrites", () => {
  const config = createNextConfig({ NEXT_OUTPUT: "export", BACKEND_PROXY_TARGET: "https://backend.test" });
  assert.equal(config.output, "export");
  assert.equal(config.basePath, DEFAULT_EXPORT_BASE_PATH);
  assert.equal(DEFAULT_EXPORT_BASE_PATH, "/tbmja-dashboard");
  assert.equal(config.trailingSlash, true);
  assert.equal("rewrites" in config, false);                    // a static site cannot proxy; the web server routes
  assert.ok(config.turbopack);
});

test("the export sub-path can be set per deployment and must be a plain path", () => {
  assert.equal(createNextConfig({ NEXT_OUTPUT: "export", NEXT_EXPORT_BASE_PATH: "/apps/tb/" }).basePath, "/apps/tb");
  for (const bad of ["tbmja", "/a b", "https://x.test/a", "/"]) {
    assert.throws(() => createNextConfig({ NEXT_OUTPUT: "export", NEXT_EXPORT_BASE_PATH: bad }), /NEXT_EXPORT_BASE_PATH/);
  }
});

test("the profile link carries the id in the query and keeps long ids exact", () => {
  assert.equal(profileHref("123456789012345678"), "/beneficiaries/profile?id=123456789012345678");
  assert.equal(profileHref("a b&c"), "/beneficiaries/profile?id=a%20b%26c");
});

test("the profile route asks for a beneficiary when the address has no id", () => {
  for (const search of ["", "?id=", "?id=%20"]) {
    globalThis.__testLocation = { search };
    assert.match(renderToStaticMarkup(createElement(ProfileRoute)), /No beneficiary selected/);
  }
});

test("the root page redirects on the server in a normal build and in the browser in a static export", () => {
  assert.throws(() => Home(), (error) => error.message === "NEXT_REDIRECT" && error.to === "/login");
  process.env.NEXT_OUTPUT = "export";
  const page = Home();
  assert.equal(page.props.to, "/login");
});

test("the active tab is highlighted with or without the trailing slash a static export adds", () => {
  const props = { dataRefreshedAt: "now", teamsNotSynced: null, totalTeams: null, needsActionBadge: 0, session: DEMO_ACCOUNTS[2] };
  for (const pathname of ["/villages", "/villages/"]) {
    globalThis.__testLocation = { pathname };
    const markup = renderToStaticMarkup(createElement(AppHeader, props));
    assert.equal((markup.match(/aria-selected="true"/g) ?? []).length, 1);
    assert.match(markup, /aria-selected="true"[^>]*>[\s\S]{0,200}?Villages/);
  }
});
