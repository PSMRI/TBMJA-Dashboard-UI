import type { OutcomesResponse, LiveStatus } from "@/types/live";
import { parseOutcomes } from "./adapters/dashboardAdapter";
import { API_BASE_URL } from "./config";
import { apiHeaders } from "./headers";

/**
 * Legacy, optional Overview outcome overlay. It is independent of the filters
 * endpoint; NEXT_PUBLIC_LIVE_OUTCOMES_ENABLED=false keeps it disabled while
 * filters are integrated. Other dashboard domains still use sample data.
 */
export const API_BASE = API_BASE_URL;
export const LIVE_ENABLED = API_BASE.length > 0 && process.env.NEXT_PUBLIC_LIVE_OUTCOMES_ENABLED !== "false";

export interface LiveResult {
  outcomes: OutcomesResponse | null;
  status: LiveStatus;
}

/**
 * Fetches outcomes with the same token/header policy as the other Java requests.
 * Existing browser cookies are also included.
 *
 * The three failure modes are reported separately because they need different
 * fixes: not signed in, blocked by CORS, or the server is unreachable.
 */
export async function fetchLiveOutcomes(signal?: AbortSignal): Promise<LiveResult> {
  if (!LIVE_ENABLED) {
    return { outcomes: null, status: { state: "demo", reason: API_BASE ? "Live outcomes are disabled" : "Live API not configured" } };
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/dashboard/outcomes`, {
      credentials: "include",
      headers: apiHeaders(),
      signal,
    });
  } catch (err) {
    // A CORS rejection surfaces as an opaque TypeError, indistinguishable from
    // a network failure at this level, so say what the likely cause is.
    return {
      outcomes: null,
      status: {
        state: "demo",
        reason: "Could not reach the API",
        detail:
          "The request was blocked before a response arrived. This is usually CORS: the API must return " +
          "Access-Control-Allow-Origin for this site and Access-Control-Allow-Credentials: true. " +
          (err instanceof Error ? err.message : ""),
      },
    };
  }

  if (res.status === 401 || res.status === 403) {
    return {
      outcomes: null,
      status: {
        state: "demo",
        reason: "Not signed in to the API",
        detail: `The API returned ${res.status}. Sign in on the API domain in this browser, then reload.`,
      },
    };
  }

  if (!res.ok) {
    return {
      outcomes: null,
      status: { state: "demo", reason: `API returned ${res.status}`, detail: res.statusText },
    };
  }

  try {
    const outcomes = parseOutcomes(await res.json());
    return {
      outcomes,
      status: {
        state: "live",
        fetchedAt: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
      },
    };
  } catch (err) {
    return {
      outcomes: null,
      status: {
        state: "demo",
        reason: "API response did not match the expected shape",
        detail: err instanceof Error ? err.message : String(err),
      },
    };
  }
}
