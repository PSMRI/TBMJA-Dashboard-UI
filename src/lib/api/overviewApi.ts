import type { OverviewData } from "@/types/overview";
import type { Filters } from "@/types/filters";
import type { Scope } from "@/types/session";
import { deriveOverview } from "@/lib/data/deriveOverview";
import { mockDelay } from "./client";

/**
 * Today: derives the panels locally from the base dataset, narrowed by the
 * user's scope and the chosen filters.
 *
 * Later: replace the body with per-panel `apiGet<T>("/overview/...", {...filters})`
 * calls (build brief section 12.2, items 4-7). Scope is NOT sent from the
 * browser in production — the server resolves it from the session and the API
 * enforces it. The slice and components calling this do not change.
 */
export function fetchOverviewData(filters: Filters, scope: Scope): Promise<OverviewData> {
  return mockDelay(deriveOverview(filters, scope));
}
