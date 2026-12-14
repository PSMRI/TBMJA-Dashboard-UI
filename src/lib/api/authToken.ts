import { USE_API_AUTH } from "@/lib/programme/config";

/**
 * Temporary shared token for development. It is readable in the browser bundle, so it is ignored
 * whenever real sign-in is on: the only token then is the one the login service returned.
 */
const bootstrapToken = USE_API_AUTH ? null : process.env.NEXT_PUBLIC_API_JWT_TOKEN?.trim() || null;
let clientToken: string | null | undefined;

/** Tokens set after login take precedence; clearing one never restores the bootstrap. */
export function getApiToken(): string | null {
  // Never share a browser login token between server requests during SSR.
  if (typeof window === "undefined") return null;
  return clientToken === undefined ? bootstrapToken : clientToken;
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
