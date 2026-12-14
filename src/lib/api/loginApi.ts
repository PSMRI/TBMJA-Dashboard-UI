import { parseLogin } from "./adapters/authAdapter";
import { encryptPassword } from "./authCrypto";
import { getAuthKey, setAuthKey } from "./authKey";
import { API_TIMEOUT_MS, AUTH_BASE_URL, AUTH_DO_LOGOUT } from "./config";
import type { LoginData } from "./contracts/auth";

/**
 * The login service sits outside RTK Query on purpose: sign-in must not carry a token (`no-auth`), and its
 * failures are shown on the login form. Every call to it goes through this one request function.
 */
async function postToService(path: string, { headers = {}, body }: { headers?: Record<string, string>; body?: string } = {}) {
  if (!AUTH_BASE_URL) throw new Error("The login service address is not configured.");
  let response: Response;
  try {
    response = await fetch(`${AUTH_BASE_URL}${path}`, {
      method: "POST", credentials: "include", signal: AbortSignal.timeout(API_TIMEOUT_MS),
      headers: { "Content-Type": "application/json", Accept: "application/json", ...headers },
      ...(body === undefined ? {} : { body }),
    });
  } catch {
    throw new Error("Could not reach the login service. Check your connection and try again.");
  }
  return { status: response.status, ok: response.ok, body: await response.json().catch((): unknown => null) };
}

/** POST user/userAuthenticate. */
export async function loginWithApi({ username, password }: { username: string; password: string }): Promise<LoginData> {
  const encrypted = await encryptPassword(password);
  const { ok, status, body } = await postToService("/user/userAuthenticate", {
    headers: { "no-auth": "true" },
    body: JSON.stringify({ userName: username.trim(), password: encrypted, authKey: "", doLogout: AUTH_DO_LOGOUT }),
  });
  const explained = Boolean(body && typeof body === "object" && typeof (body as { errorMessage?: unknown }).errorMessage === "string");
  if (!ok && !explained) throw new Error(`Sign-in failed (HTTP ${status}).`);
  if (body === null) throw new Error("The login service returned an unexpected response.");
  return parseLogin(body);
}

/**
 * POST user/userLogout: ends the session on the service, which expires the HttpOnly cookie.
 * The key is passed in because the caller has already cleared its own copy.
 */
export async function logoutWithApi(key: string | null): Promise<void> {
  await postToService("/user/userLogout", { headers: key ? { Authorization: key } : {} });
}

/**
 * POST user/getLoginResponse: the login data for the session the cookie and stored key belong to.
 * Null means there is no session to restore (nothing stored, or the service no longer accepts it).
 */
export async function restoreWithApi(): Promise<LoginData | null> {
  const key = getAuthKey();
  if (!key) return null;
  const { ok, status, body } = await postToService("/user/getLoginResponse", { headers: { Authorization: key }, body: "{}" });
  if (status === 401 || status === 403) { setAuthKey(null); return null; }
  if (!ok || body === null) throw new Error(`Could not restore the session (HTTP ${status}).`);
  try {
    const login = parseLogin(body);
    // The restore response carries no key of its own, so the stored one stays.
    return { ...login, key: login.key ?? key };
  } catch {
    setAuthKey(null);
    return null;
  }
}
