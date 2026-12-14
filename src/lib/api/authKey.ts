const STORAGE_KEY = "tbmja.authKey";
let memory: string | null = null;

function storage(): Storage | null {
  try { return typeof window === "undefined" ? null : window.sessionStorage ?? null; } catch { return null; }
}

/**
 * The session key the login service returns next to the cookie. It is sent as `Authorization` on the
 * login service's own calls (logout, restoring a session). It lives in sessionStorage so a refresh can
 * restore the session; the tab's storage is cleared when the tab closes. The JWT is never stored here:
 * it stays in the HttpOnly cookie, and the key alone does not authenticate a request.
 */
export function getAuthKey(): string | null {
  if (typeof window === "undefined") return null;
  return storage()?.getItem(STORAGE_KEY) || memory;
}

export function setAuthKey(key: string | null): void {
  if (typeof window === "undefined") return;
  memory = key?.trim() || null;
  try {
    if (memory) storage()?.setItem(STORAGE_KEY, memory);
    else storage()?.removeItem(STORAGE_KEY);
  } catch { /* storage unavailable (private mode): the in-memory copy still serves this page */ }
}
