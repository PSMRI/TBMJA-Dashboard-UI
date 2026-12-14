/** Public configuration only. These values are included in the browser build. */
export const API_BASE_URL = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/+$/, "");

export const API_TIMEOUT_MS = 15_000;

export const SKIP_NGROK_WARNING = process.env.NEXT_PUBLIC_NGROK_SKIP_WARNING === "true";

/** Login service origin and path (for example https://host/common-api); it is not the same prefix as the dashboard API. */
export const AUTH_BASE_URL = (process.env.NEXT_PUBLIC_AUTH_BASE_URL ?? "").replace(/\/+$/, "");

/** `doLogout` on the login request ends the user's other sessions. The web login leaves them alone unless this is "true". */
export const AUTH_DO_LOGOUT = process.env.NEXT_PUBLIC_AUTH_DO_LOGOUT === "true";
