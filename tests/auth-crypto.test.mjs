import test from "node:test";
import assert from "node:assert/strict";
import { createDecipheriv, pbkdf2Sync } from "node:crypto";

process.env.NEXT_PUBLIC_AUTH_BASE_URL = "https://auth.test/common-api";
const { PASSWORD_SCHEME, createPasswordEncoder, encryptPassword, setPasswordEncoder } = await import("../src/lib/api/authCrypto.ts");
const { loginWithApi } = await import("../src/lib/api/loginApi.ts");
const fixture = await import("./fixtures/login.mjs");

/** An independent reading of the service's format (node:crypto), so the encoder is not checked against itself. */
function decrypt(value, scheme = PASSWORD_SCHEME) {
  const saltHex = scheme.saltBytes * 2, ivHex = scheme.ivBytes * 2;
  const salt = Buffer.from(value.slice(0, saltHex), "hex");
  const iv = Buffer.from(value.slice(saltHex, saltHex + ivHex), "hex");
  const key = pbkdf2Sync(scheme.passphrase, salt, scheme.iterations, scheme.keyBits / 8, "sha512");
  const decipher = createDecipheriv("aes-256-cbc", key, iv);
  return Buffer.concat([decipher.update(Buffer.from(value.slice(saltHex + ivHex), "base64")), decipher.final()]).toString("utf8");
}

test.afterEach(() => setPasswordEncoder(null));

test("the value is salt(64 hex) + iv(32 hex) + base64 ciphertext, and decrypts to the password", async () => {
  const value = await encryptPassword("Test@123");
  assert.match(value, /^[0-9a-f]{96}[A-Za-z0-9+/]+={0,2}$/);
  assert.equal(value.length, 96 + 24);                       // one AES block for a short password, as the service's own app sends
  assert.equal(decrypt(value), "Test@123");
});

test("non-ASCII and long passwords survive the round trip", async () => {
  for (const password of ["pässwörd✓", "x".repeat(100), " spaced out "]) {
    assert.equal(decrypt(await encryptPassword(password)), password);
  }
});

test("every sign-in uses a fresh salt and IV", async () => {
  const [a, b] = [await encryptPassword("same"), await encryptPassword("same")];
  assert.notEqual(a, b);
  assert.notEqual(a.slice(0, 96), b.slice(0, 96));
});

test("a changed scheme is a data change: the encoder follows the scheme it is given", async () => {
  const scheme = { ...PASSWORD_SCHEME, passphrase: "another passphrase", iterations: 10 };
  const value = await createPasswordEncoder(scheme)("Test@123");
  assert.equal(decrypt(value, scheme), "Test@123");
  assert.throws(() => decrypt(value), /bad decrypt|wrong final block/i);
});

test("without a secure context the encoder refuses with a readable message", async () => {
  await assert.rejects(createPasswordEncoder(PASSWORD_SCHEME, null)("x"), /secure \(HTTPS\) connection/);
  await assert.rejects(createPasswordEncoder(PASSWORD_SCHEME, { getRandomValues: () => new Uint8Array(1) })("x"), /secure \(HTTPS\) connection/);
});

test("an injected encoder replaces the scheme and null restores it", async () => {
  setPasswordEncoder(async () => "stub");
  assert.equal(await encryptPassword("x"), "stub");
  setPasswordEncoder(null);
  assert.equal(decrypt(await encryptPassword("x")), "x");
});

test("the login request carries the encrypted password, never the typed one", async () => {
  const originalFetch = globalThis.fetch;
  let body;
  globalThis.fetch = async (_url, options) => { body = JSON.parse(options.body); return Response.json(fixture.login); };
  try {
    await loginWithApi({ username: "test.user", password: "Test@123" });
  } finally { globalThis.fetch = originalFetch; }
  assert.notEqual(body.password, "Test@123");
  assert.equal(JSON.stringify(body).includes("Test@123"), false);
  assert.equal(decrypt(body.password), "Test@123");
  assert.deepEqual(Object.keys(body), ["userName", "password", "authKey", "doLogout"]);
});
