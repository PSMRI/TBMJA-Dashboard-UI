import test from "node:test";
import assert from "node:assert/strict";
import * as fixture from "./fixtures/login.mjs";

process.env.NEXT_PUBLIC_API_BASE_URL = "https://java.test";
process.env.NEXT_PUBLIC_API_JWT_TOKEN = "bootstrap-token";
process.env.NEXT_PUBLIC_AUTH_SOURCE = "api";
process.env.NEXT_PUBLIC_AUTH_BASE_URL = "https://auth.test/common-api/";
globalThis.window = {};
const { parseLogin } = await import("../src/lib/api/adapters/authAdapter.ts");
const { loginWithApi } = await import("../src/lib/api/loginApi.ts");
const { setPasswordEncoder } = await import("../src/lib/api/authCrypto.ts");
const { getApiToken } = await import("../src/lib/api/authToken.ts");
const { apiHeaders } = await import("../src/lib/api/headers.ts");
const { makeStore } = await import("../src/store/index.ts");
const { loginWithCredentials, signOut } = await import("../src/store/slices/authSlice.ts");
const { sessionFromLogin } = await import("../src/features/auth/loginSession.ts");
const { filtersApi } = await import("../src/lib/api/endpoints/filtersApi.ts");

const originalFetch = globalThis.fetch;
test.afterEach(() => { globalThis.fetch = originalFetch; setPasswordEncoder(null); });

test("parseLogin keeps only identity, token and service roles", () => {
  const login = parseLogin(fixture.login);
  assert.deepEqual(login, { userId: "1", username: "test.user", name: "Test User", token: "fake-access-token", key: "fake-key", designation: "Counsellor", roles: ["Counsellor", "Nurse"], access: { role: null, scope: { level: "national" } } });
  assert.equal(JSON.stringify(login).includes("example.invalid"), false);
});

test("parseLogin shows the service's reason on a rejected sign-in and rejects incomplete successes", () => {
  assert.throws(() => parseLogin(fixture.rejected), /Invalid username or password/);
  assert.throws(() => parseLogin({ data: { isAuthenticated: false }, errorMessage: "Success" }), /Check your username and password/);
  assert.throws(() => parseLogin({ data: { ...fixture.login.data, userID: null } }), /userID/);
  assert.equal(parseLogin({ data: { ...fixture.login.data, fullName: undefined, designation: undefined, previlegeObj: undefined } }).name, "test.user");
});

test("a sign-in answered with a cookie only (no token in the body) is accepted without a token", () => {
  const { jwtToken, ...cookieOnly } = fixture.login.data;
  assert.equal(jwtToken, "fake-access-token");
  for (const body of [cookieOnly, { ...cookieOnly, jwtToken: "" }, { ...cookieOnly, jwtToken: null }]) {
    const login = parseLogin({ data: body });
    assert.equal(login.token, null);
    assert.equal(login.userId, "1");
  }
});

test("sessionFromLogin invents no dashboard role or scope", () => {
  const session = sessionFromLogin(parseLogin(fixture.login));
  assert.deepEqual(session, { userId: "1", name: "Test User", role: null, scopeLabel: "Counsellor", scope: { level: "national" } });
});

test("nothing is sent when the password cannot be encrypted", async () => {
  setPasswordEncoder(async () => { throw new Error("Sign-in needs a secure (HTTPS) connection."); });
  globalThis.fetch = async () => { throw new Error("must not be called"); };
  await assert.rejects(loginWithApi({ username: "a", password: "b" }), /secure \(HTTPS\)/);
});

test("the shared development token is never used while real sign-in is on", () => {
  assert.equal(getApiToken(), null);
});

test("the login request carries no token, the encoded password and the documented body", async () => {
  setPasswordEncoder(async (password) => `enc(${password})`);
  let seen;
  globalThis.fetch = async (url, options) => { seen = { url, options }; return Response.json(fixture.login); };
  const login = await loginWithApi({ username: " test.user ", password: "secret" });
  assert.equal(login.token, "fake-access-token");
  assert.equal(seen.url, "https://auth.test/common-api/user/userAuthenticate");
  assert.equal(seen.options.method, "POST");
  assert.equal(seen.options.credentials, "include");
  assert.equal(seen.options.headers["no-auth"], "true");
  assert.equal("jwtToken" in seen.options.headers, false);
  assert.deepEqual(JSON.parse(seen.options.body), { userName: "test.user", password: "enc(secret)", authKey: "", doLogout: false });
});

test("login failures become readable messages", async () => {
  setPasswordEncoder(async (password) => password);
  const attempt = (respond) => { globalThis.fetch = respond; return loginWithApi({ username: "a", password: "b" }); };
  await assert.rejects(attempt(async () => Response.json(fixture.rejected)), /Invalid username or password/);
  await assert.rejects(attempt(async () => new Response("<html>", { status: 502 })), /HTTP 502/);
  await assert.rejects(attempt(async () => new Response("<html>", { status: 200 })), /unexpected response/);
  await assert.rejects(attempt(async () => { throw new TypeError("network"); }), /Could not reach the login service/);
});

test("signing in by cookie sets the session, stores no token and sends no token header afterwards", async () => {
  setPasswordEncoder(async (password) => password);
  const store = makeStore();
  const { jwtToken, ...cookieOnly } = fixture.login.data;
  globalThis.fetch = async () => Response.json({ ...fixture.login, data: cookieOnly });
  const result = await store.dispatch(loginWithCredentials({ username: "test.user", password: "x" }));
  assert.equal(loginWithCredentials.fulfilled.match(result), true);
  assert.equal(store.getState().auth.session.userId, "1");
  assert.equal(getApiToken(), null);
  assert.equal(apiHeaders().has("jwtToken"), false);
  assert.equal(jwtToken.length > 0, true);
});

test("signing in stores the token and session; signing out clears the token, session and cached data", async () => {
  setPasswordEncoder(async (password) => password);
  const store = makeStore();
  globalThis.fetch = async () => Response.json(fixture.login);
  const result = await store.dispatch(loginWithCredentials({ username: "test.user", password: "x" }));
  assert.equal(loginWithCredentials.fulfilled.match(result), true);
  assert.equal(getApiToken(), "fake-access-token");
  assert.equal(store.getState().auth.session.userId, "1");

  globalThis.fetch = async () => Response.json({ applied: {}, names: {}, period: {}, options: { states: [] } });
  const subscription = store.dispatch(filtersApi.endpoints.getFilters.initiate({ params: {}, sessionKey: "1" }));
  await subscription.unwrap();
  assert.equal(Object.keys(store.getState().programmeApi.queries).length > 0, true);
  subscription.unsubscribe();

  store.dispatch(signOut("bye"));
  assert.equal(getApiToken(), null);
  assert.equal(store.getState().auth.session, null);
  assert.equal(store.getState().auth.error, "bye");
  assert.equal(Object.keys(store.getState().programmeApi.queries).length, 0);
});

test("a failed sign-in keeps the user out and shows the reason", async () => {
  setPasswordEncoder(async (password) => password);
  const store = makeStore();
  globalThis.fetch = async () => Response.json(fixture.rejected);
  await store.dispatch(loginWithCredentials({ username: "test.user", password: "x" }));
  assert.equal(store.getState().auth.session, null);
  assert.equal(store.getState().auth.status, "failed");
  assert.match(store.getState().auth.error, /Invalid username or password/);
});

test("a 401 from the API signs the user out with an explanation", async () => {
  setPasswordEncoder(async (password) => password);
  const store = makeStore();
  globalThis.fetch = async () => Response.json(fixture.login);
  await store.dispatch(loginWithCredentials({ username: "test.user", password: "x" }));
  assert.equal(Boolean(store.getState().auth.session), true);
  globalThis.fetch = async () => new Response("{}", { status: 401 });
  const request = store.dispatch(filtersApi.endpoints.getFilters.initiate({ params: {}, sessionKey: "1" }));
  await request.then(() => undefined);
  request.unsubscribe();
  assert.equal(store.getState().auth.session, null);
  assert.match(store.getState().auth.error, /session has ended/);
  assert.equal(getApiToken(), null);
});
