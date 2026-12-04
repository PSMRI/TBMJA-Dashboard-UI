/**
 * Shared fetch wrapper. Not used by any fetcher yet (everything returns mock
 * data today) — wired up so swapping a fetcher to a real call later is just
 * `apiGet<T>("/overview/kpis", params)` instead of `Promise.resolve(mock)`.
 */

const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";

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

  const res = await fetch(`${BASE_URL}${path}${query}`, {
    credentials: "include",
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
