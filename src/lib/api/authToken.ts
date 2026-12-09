/** Temporary bootstrap for browser requests until Java login is integrated. */
const bootstrapToken = process.env.NEXT_PUBLIC_API_JWT_TOKEN?.trim() || null;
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
