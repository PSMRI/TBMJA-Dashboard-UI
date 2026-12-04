import { OUTCOME_KEYS, type OutcomesResponse, type LiveStatus } from "@/types/live";

/**
 * Base URL of the programme API. Set NEXT_PUBLIC_API_BASE_URL to switch the
 * dashboard from derived demo figures to live data; leave it unset and every
 * screen keeps working on the local dataset.
 */
export const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") ?? "";
export const LIVE_ENABLED = API_BASE.length > 0;

/**
 * Validates the payload before anything renders it. A contract change must
 * fail loudly here rather than quietly producing NaN in a KPI card.
 */
function parseOutcomes(raw: unknown): OutcomesResponse {
  if (!raw || typeof raw !== "object") throw new Error("Response was not an object");
  const obj = raw as Record<string, unknown>;
  const missing = OUTCOME_KEYS.filter((k) => typeof obj[k] !== "number" || !Number.isFinite(obj[k]));
  if (missing.length) {
    throw new Error(`Missing or non-numeric field(s): ${missing.join(", ")}`);
  }
  return Object.fromEntries(OUTCOME_KEYS.map((k) => [k, obj[k]])) as unknown as OutcomesResponse;
}

export interface LiveResult {
  outcomes: OutcomesResponse | null;
  status: LiveStatus;
}

/**
 * Fetches the live outcomes. Auth is the session cookie the browser already
 * holds for the API's domain, so this must run in the browser with
 * credentials included — the server has no access to that cookie.
 *
 * The three failure modes are reported separately because they need different
 * fixes: not signed in, blocked by CORS, or the server is unreachable.
 */
export async function fetchLiveOutcomes(signal?: AbortSignal): Promise<LiveResult> {
  if (!LIVE_ENABLED) {
    return { outcomes: null, status: { state: "demo", reason: "Live API not configured" } };
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/dashboard/outcomes`, {
      credentials: "include",
      headers: { Accept: "application/json", "ngrok-skip-browser-warning": "true" },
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
