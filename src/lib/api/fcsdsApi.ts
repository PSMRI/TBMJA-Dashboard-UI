import type { FcsdsData } from "@/types/fcsds";
import type { Filters } from "@/types/filters";
import type { Scope } from "@/types/session";
import { deriveFcsds } from "@/lib/data/deriveFcsds";
import { mockDelay } from "./client";

/**
 * Today: derives the monitoring sheet locally.
 * Later: build brief section 12.2, item 12 — the indicator list with its
 * mapping to the guide's 1–33 numbering, quarterly targets, monthly actuals,
 * sex/age splits and an availability flag plus reason per indicator.
 */
export function fetchFcsdsData(filters: Filters, scope: Scope): Promise<FcsdsData> {
  return mockDelay(deriveFcsds(filters, scope));
}
