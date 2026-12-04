import type { CascadeData } from "@/types/cascade";
import type { Filters } from "@/types/filters";
import type { Scope } from "@/types/session";
import { deriveCascade } from "@/lib/data/deriveCascade";
import { mockDelay } from "./client";

/**
 * Today: derives the cascade breakdowns locally from the base dataset.
 * Later: the endpoints in build brief section 12.2, item 5 — each returning
 * numerator and denominator per indicator so the UI never recomputes rates.
 */
export function fetchCascadeData(filters: Filters, scope: Scope): Promise<CascadeData> {
  return mockDelay(deriveCascade(filters, scope));
}
