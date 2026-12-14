import test from "node:test";
import assert from "node:assert/strict";

const { backendRewrites, PROXIED_PREFIXES } = await import("../src/lib/api/proxyRewrites.ts");

test("each backend prefix is forwarded to the same path on the target, query string included by Next", () => {
  assert.deepEqual(backendRewrites("https://backend.test"), [
    { source: "/common-api/:path*", destination: "https://backend.test/common-api/:path*" },
    { source: "/tbmja-api/:path*", destination: "https://backend.test/tbmja-api/:path*" },
  ]);
  assert.deepEqual(PROXIED_PREFIXES, ["/common-api", "/tbmja-api"]);
});

test("a trailing slash on the target is ignored", () => {
  assert.equal(backendRewrites("https://backend.test///")[0].destination, "https://backend.test/common-api/:path*");
});

test("no target means no proxy, so direct setups and demo builds are untouched", () => {
  assert.deepEqual(backendRewrites(undefined), []);
  assert.deepEqual(backendRewrites("  "), []);
});

test("a target with a path or without a scheme fails fast instead of producing broken routes", () => {
  assert.throws(() => backendRewrites("https://backend.test/common-api"), /origin/);
  assert.throws(() => backendRewrites("backend.test"), /origin/);
});

test("next.config exposes the rewrites from the server-only variable", async () => {
  process.env.BACKEND_PROXY_TARGET = "https://backend.test";
  const { default: config } = await import("../next.config.ts");
  assert.equal((await config.rewrites()).length, 2);
  delete process.env.BACKEND_PROXY_TARGET;
  assert.deepEqual(await config.rewrites(), []);
});
