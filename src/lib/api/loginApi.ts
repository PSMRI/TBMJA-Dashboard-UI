import { parseLogin } from "./adapters/authAdapter";
import { encryptPassword } from "./authCrypto";
import { API_TIMEOUT_MS, AUTH_BASE_URL, AUTH_DO_LOGOUT } from "./config";
import type { LoginData } from "./contracts/auth";

/**
 * POST user/userAuthenticate on the login service. It sits outside RTK Query on purpose: the
 * request must not carry a token (`no-auth`), and its failures are shown on the login form.
 */
export async function loginWithApi({ username, password }: { username: string; password: string }): Promise<LoginData> {
  if (!AUTH_BASE_URL) throw new Error("The login service address is not configured.");
  const encrypted = await encryptPassword(password);
  let response: Response;
  try {
    response = await fetch(`${AUTH_BASE_URL}/user/userAuthenticate`, {
      method: "POST", credentials: "include", signal: AbortSignal.timeout(API_TIMEOUT_MS),
      headers: { "Content-Type": "application/json", Accept: "application/json", "no-auth": "true" },
      body: JSON.stringify({ userName: username.trim(), password: encrypted, authKey: "", doLogout: AUTH_DO_LOGOUT }),
    });
  } catch {
    throw new Error("Could not reach the login service. Check your connection and try again.");
  }
  const body: unknown = await response.json().catch(() => null);
  const explained = Boolean(body && typeof body === "object" && typeof (body as { errorMessage?: unknown }).errorMessage === "string");
  if (!response.ok && !explained) throw new Error(`Sign-in failed (HTTP ${response.status}).`);
  if (body === null) throw new Error("The login service returned an unexpected response.");
  return parseLogin(body);
}
