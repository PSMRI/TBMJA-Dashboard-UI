import type { VillagesData } from "@/types/villages";
import type { Filters } from "@/types/filters";
import type { Scope } from "@/types/session";
import { deriveVillages } from "@/lib/data/deriveVillages";
import { mockDelay } from "./client";

/**
 * Today: derives the village list and camp summary locally.
 * Later: build brief section 12.2, items 14-15 — the village list with server
 * side search, sort and paging, and the camp summary fields (DB-11 to DB-18)
 * including the configurable reason lists.
 */
export function fetchVillagesData(filters: Filters, scope: Scope): Promise<VillagesData> {
  return mockDelay(deriveVillages(filters, scope));
}
