import type { TeamsData } from "@/types/teams";
import type { Filters } from "@/types/filters";
import type { Scope } from "@/types/session";
import { deriveTeams } from "@/lib/data/deriveTeams";
import { mockDelay } from "./client";

/**
 * Today: derives sync status and the user list locally.
 * Later: build brief section 12.2, item 13 (last sync per team, field days,
 * data checks) and item 19 (users and roles).
 */
export function fetchTeamsData(filters: Filters, scope: Scope): Promise<TeamsData> {
  return mockDelay(deriveTeams(filters, scope));
}
