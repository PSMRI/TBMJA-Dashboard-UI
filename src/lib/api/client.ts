/**
 * @deprecated Legacy GET helper, retained for compatibility. New Java integrations use
 * the shared RTK Query baseApi/baseQuery; mock domain fetchers below continue
 * to use mockDelay until their endpoints are integrated.
 */

import { API_BASE_URL } from "./config";
import { apiHeaders } from "./headers";

export async function apiGet<T>(
  path: string,
  params?: Record<string, string | number | undefined>
): Promise<T> {
  const query = params
    ? "?" +
      Object.entries(params)
        .filter(([, v]) => v !== undefined)
        .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
        .join("&")
    : "";

  const res = await fetch(`${API_BASE_URL}${path}${query}`, {
    credentials: "include",
    headers: apiHeaders(),
  });

  if (!res.ok) {
    throw new Error(`API error ${res.status} on ${path}`);
  }

  return res.json() as Promise<T>;
}

/**
 * Simulates network latency so loading states are visible in the demo.
 *
 * Set NEXT_PUBLIC_LATENCY_CHAOS to a millisecond ceiling to randomise it
 * instead. Real networks deliver responses out of order; a constant delay never
 * does, which would let a stale-response bug pass every test unnoticed.
 * `scripts/race.mjs` relies on this.
 */
export function mockDelay<T>(data: T, ms = 300): Promise<T> {
  const chaos = Number(process.env.NEXT_PUBLIC_LATENCY_CHAOS ?? 0);
  const delay = chaos > 0 ? Math.floor(Math.random() * chaos) : ms;
  return new Promise((resolve) => setTimeout(() => resolve(data), delay));
}
