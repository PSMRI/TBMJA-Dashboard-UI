import type { NeedsActionData } from "@/types/needsAction";
import type { Filters } from "@/types/filters";
import type { Scope } from "@/types/session";
import { deriveNeedsAction } from "@/lib/data/deriveNeedsAction";
import { mockDelay } from "./client";

/**
 * Today: derives the queues locally, narrowed by scope and filters.
 * Later: one call per queue (build brief section 12.2, item 8) returning the
 * count, the ">14 days" count, the ageing buckets and a page of rows. Scope is
 * resolved server-side in production — it is not sent from the browser.
 */
export function fetchNeedsActionData(filters: Filters, scope: Scope): Promise<NeedsActionData> {
  return mockDelay(deriveNeedsAction(filters, scope));
}
