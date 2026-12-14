import test from "node:test";
import assert from "node:assert/strict";
import * as fixture from "./fixtures/login.mjs";

process.env.NEXT_PUBLIC_API_BASE_URL = "https://java.test";
process.env.NEXT_PUBLIC_AUTH_SOURCE = "api";
process.env.NEXT_PUBLIC_AUTH_BASE_URL = "https://auth.test/common-api";
const stored = new Map();
globalThis.window = { sessionStorage: { getItem: (k) => stored.get(k) ?? null, setItem: (k, v) => stored.set(k, String(v)), removeItem: (k) => stored.delete(k) } };

const { getAuthKey, setAuthKey } = await import("../src/lib/api/authKey.ts");
const { apiHeaders } = await import("../src/lib/api/headers.ts");
const { getApiToken } = await import("../src/lib/api/authToken.ts");
const { setPasswordEncoder } = await import("../src/lib/api/authCrypto.ts");
const { makeStore } = await import("../src/store/index.ts");
const { loginWithCredentials, restoreSession, signOut, signOutFromService } = await import("../src/store/slices/authSlice.ts");
const { filtersApi } = await import("../src/lib/api/endpoints/filtersApi.ts");

const originalFetch = globalThis.fetch;
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
test.beforeEach(() => { setAuthKey(null); stored.clear(); setPasswordEncoder(async (password) => password); });
test.afterEach(() => { globalThis.fetch = originalFetch; setPasswordEncoder(null); });

const restoreBody = { data: { isAuthenticated: true, userID: 959, userName: "admin.user", fullName: "Admin  User", previlegeObj: [{ roles: [{ RoleName: "ProviderAdmin" }] }] }, statusCode: 200, errorMessage: "Success" };

async function signedIn() {
  const store = makeStore();
  globalThis.fetch = async () => Response.json(fixture.login);
  await store.dispatch(loginWithCredentials({ username: "test.user", password: "x" }));
  return store;
}

test("the key lives in sessionStorage for the tab and survives a reload, which starts with an empty memory", () => {
  setAuthKey("  abc  ");
  assert.equal(stored.get("tbmja.authKey"), "abc");
  assert.equal(getAuthKey(), "abc");
  setAuthKey(null);
  assert.equal(stored.has("tbmja.authKey"), false);
  stored.set("tbmja.authKey", "from-an-earlier-page-load");
  assert.equal(getAuthKey(), "from-an-earlier-page-load");
});

test("signing in keeps the service key; signing out clears it everywhere", async () => {
  const store = await signedIn();
  assert.equal(getAuthKey(), "fake-key");
  assert.equal(stored.get("tbmja.authKey"), "fake-key");
  store.dispatch(signOut());
  assert.equal(getAuthKey(), null);
  assert.equal(stored.size, 0);
});

test("the shared API header policy never sends the key, so data APIs are unchanged", async () => {
  await signedIn();
  assert.equal(getAuthKey(), "fake-key");
  assert.equal(apiHeaders().has("authorization"), false);
});

test("the user's sign-out clears the app at once, then asks the service to end the session with the key", async () => {
  const store = await signedIn();
  const calls = [];
  globalThis.fetch = async (url, options) => { calls.push({ url, options }); return Response.json({ data: { response: "Success" } }); };
  store.dispatch(signOutFromService());
  assert.equal(store.getState().auth.session, null);                        // no waiting on the network
  assert.equal(getAuthKey(), null);
  await settle();
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://auth.test/common-api/user/userLogout");
  assert.equal(calls[0].options.method, "POST");
  assert.equal(calls[0].options.credentials, "include");
  assert.equal(calls[0].options.headers.Authorization, "fake-key");
  assert.equal("body" in calls[0].options, false);
});

test("a failed logout request never blocks or breaks sign-out", async () => {
  const store = await signedIn();
  globalThis.fetch = async () => { throw new Error("offline"); };
  store.dispatch(signOutFromService());
  await settle();
  assert.equal(store.getState().auth.session, null);
});

test("a 401 from the API signs out without calling the logout endpoint", async () => {
  const store = await signedIn();
  const urls = [];
  globalThis.fetch = async (url) => { urls.push(String(url)); return new Response("{}", { status: 401 }); };
  const request = store.dispatch(filtersApi.endpoints.getFilters.initiate({ params: {}, sessionKey: "1" }));
  await request.then(() => undefined);
  request.unsubscribe();
  await settle();
  assert.equal(store.getState().auth.session, null);
  assert.equal(urls.some((url) => url.includes("userLogout")), false);
});

test("until a restore has been tried, the app is not yet 'restored'; with nothing stored it makes no request", async () => {
  const store = makeStore();
  assert.equal(store.getState().auth.restored, false);
  globalThis.fetch = async () => { throw new Error("must not be called"); };
  await store.dispatch(restoreSession());
  assert.equal(store.getState().auth.restored, true);
  assert.equal(store.getState().auth.session, null);
  assert.equal(store.getState().auth.error, null);
});

test("a stored key resumes the session through getLoginResponse and stays stored", async () => {
  setAuthKey("stored-key");
  const store = makeStore();
  const calls = [];
  globalThis.fetch = async (url, options) => { calls.push({ url, options }); return Response.json(restoreBody); };
  await store.dispatch(restoreSession());
  assert.equal(calls[0].url, "https://auth.test/common-api/user/getLoginResponse");
  assert.equal(calls[0].options.method, "POST");
  assert.equal(calls[0].options.body, "{}");
  assert.equal(calls[0].options.headers.Authorization, "stored-key");
  assert.equal(store.getState().auth.session.userId, "959");
  assert.equal(store.getState().auth.session.scopeLabel, "ProviderAdmin");
  assert.equal(store.getState().auth.restored, true);
  assert.equal(getAuthKey(), "stored-key");
  assert.equal(getApiToken(), null);                                          // cookie mode: no token handled here
});

test("a session the service no longer accepts is dropped quietly and the stored key is cleared", async () => {
  for (const reply of [() => new Response("{}", { status: 401 }), () => Response.json({ data: null, errorMessage: "expired" })]) {
    setAuthKey("old-key");
    const store = makeStore();
    globalThis.fetch = async () => reply();
    await store.dispatch(restoreSession());
    assert.equal(store.getState().auth.session, null);
    assert.equal(store.getState().auth.error, null);
    assert.equal(store.getState().auth.restored, true);
    assert.equal(getAuthKey(), null);
  }
});

test("a server error while restoring leaves the user at the login page and keeps the key for a retry", async () => {
  setAuthKey("keep-me");
  const store = makeStore();
  globalThis.fetch = async () => new Response("{}", { status: 500 });
  await store.dispatch(restoreSession());
  assert.equal(store.getState().auth.session, null);
  assert.equal(store.getState().auth.restored, true);
  assert.equal(getAuthKey(), "keep-me");
});

test("a sign-in that completes during a restore is not overwritten by it", async () => {
  setAuthKey("stored-key");
  const store = makeStore();
  let release;
  globalThis.fetch = (url) => String(url).includes("getLoginResponse")
    ? new Promise((resolve) => { release = () => resolve(Response.json({ data: null, errorMessage: "expired" })); })
    : Promise.resolve(Response.json(fixture.login));
  const restoring = store.dispatch(restoreSession());
  await store.dispatch(loginWithCredentials({ username: "test.user", password: "x" }));
  release();
  await restoring;
  assert.equal(store.getState().auth.session.userId, "1");
});
