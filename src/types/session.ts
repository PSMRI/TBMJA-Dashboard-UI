import type { Screen } from "@/lib/access/screens";

export type Role =
  | "NATIONAL_ADMIN"
  | "STATE_ADMIN"
  | "DISTRICT_ADMIN"
  | "BLOCK_TU_ADMIN"
  | "PHI_ADMIN"
  | "VILLAGE_USER"
  | "CAMP_TEAM_LEAD"
  | "SYSTEM_ADMIN"
  | "STORES_MANAGER";

export type ScopeLevel =
  | "national" | "state" | "district" | "block" | "phi" | "village" | "camp_team";

/**
 * What the user is allowed to see (DB-02). In production this is resolved
 * server-side at login and enforced by the API — the UI only reflects it.
 */
export interface Scope {
  level: ScopeLevel;
  state?: string;
  district?: string;
  block?: string;
  phi?: string;
  village?: string;
  team?: string;
}

export interface Session {
  userId: string;
  name: string;
  /** Null when the sign-in source (the live login service) does not name a dashboard role. */
  role: Role | null;
  /** Screens the user may open. Left out when nothing narrows them (see lib/access). */
  permissions?: Screen[];
  scopeLabel: string;
  scope: Scope;
}
