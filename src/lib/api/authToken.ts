/** The only token is the one the login service returned; the browser keeps it in memory, never in the bundle. */
let clientToken: string | null = null;

export function getApiToken(): string | null {
  // Never share a browser login token between server requests during SSR.
  if (typeof window === "undefined") return null;
  return clientToken;
}

/** Call with the Java login response token; call with null on logout. */
export function setApiToken(token: string | null): void {
  if (typeof window === "undefined") throw new Error("Set the API login token in the browser.");
  clientToken = token?.trim() || null;
}

let unauthorizedHandler: (() => void) | null = null;

/** The app registers one reaction to a 401 (sign out); transport code only reports it. */
export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

export function notifyUnauthorized(): void {
  unauthorizedHandler?.();
}
