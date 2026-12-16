import { API_BASE_URL } from "@/lib/api/config";

/** Public programme configuration. Explicit API mode also supports same-origin Java. */
export const FILTERS_SOURCE = process.env.NEXT_PUBLIC_FILTERS_SOURCE
  ?? (API_BASE_URL ? "api" : "demo");

export const USE_API_FILTERS = FILTERS_SOURCE === "api";

export const PROGRAMME_START_DATE = process.env.NEXT_PUBLIC_PROGRAMME_START_DATE ?? "";

/** Feature sources are independent; demo geography must not disable dashboard requests. */
export const USE_API_CAMPS = (process.env.NEXT_PUBLIC_CAMPS_SOURCE ?? (API_BASE_URL ? "api" : "demo")) === "api";
export const USE_API_DASHBOARD = (process.env.NEXT_PUBLIC_DASHBOARD_SOURCE ?? (API_BASE_URL ? "api" : "demo")) === "api";


/** Real sign-in against the login service. Demo (default) keeps the sample accounts. */
/** The fleet console the "Fleet" menu item opens. Set per environment; there is no default, and without it the menu item stays a placeholder. */
export const FLEET_URL = process.env.NEXT_PUBLIC_FLEET_URL;

export const USE_API_AUTH = process.env.NEXT_PUBLIC_AUTH_SOURCE === "api";
/** Whether the signed-in user's scope pins the filters: sample accounts always do, live ones when sign-in is real. */
export const APPLY_SESSION_SCOPE = !USE_API_FILTERS || USE_API_AUTH;
