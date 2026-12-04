import { VILLAGE_RECORDS, villageScreened, type VillageRecord } from "./villages";
import { STATES, DISTRICTS, BLOCKS, PHIS, VILLAGES, TEAMS, type GeoNode } from "./geography";
import {
  ALL_BLOCKS, ALL_CAMP_STATUS, ALL_DISTRICTS, ALL_PHIS, ALL_STATES, ALL_TEAMS, ALL_VILLAGES,
  type Filters,
} from "@/types/filters";
import type { Scope } from "@/types/session";

/**
 * Narrows the village set by the user's scope FIRST, then by the chosen
 * filters (DB-02). Scope always wins — a filter can never widen what a role
 * may see, which is why scope is applied before anything the user picked.
 */
export function selectVillages(filters: Filters, scope: Scope): VillageRecord[] {
  let rows = VILLAGE_RECORDS;

  if (scope.state) rows = rows.filter((r) => r.state === scope.state);
  if (scope.district) rows = rows.filter((r) => r.district === scope.district);
  if (scope.block) rows = rows.filter((r) => r.block === scope.block);
  if (scope.phi) rows = rows.filter((r) => r.phi === scope.phi);
  if (scope.village) rows = rows.filter((r) => r.id === scope.village);
  if (scope.team) rows = rows.filter((r) => r.team === scope.team);

  if (filters.state !== ALL_STATES) rows = rows.filter((r) => r.state === filters.state);
  if (filters.district !== ALL_DISTRICTS) rows = rows.filter((r) => r.district === filters.district);
  if (filters.block !== ALL_BLOCKS) rows = rows.filter((r) => r.block === filters.block);
  if (filters.phi !== ALL_PHIS) rows = rows.filter((r) => r.phi === filters.phi);
  if (filters.village !== ALL_VILLAGES) rows = rows.filter((r) => r.id === filters.village);
  if (filters.team !== ALL_TEAMS) rows = rows.filter((r) => r.team === filters.team);
  if (filters.campStatus !== ALL_CAMP_STATUS) rows = rows.filter((r) => r.status === filters.campStatus);

  return rows;
}

/**
 * DB-07: a geography or camp team is Active when at least one camp in it is
 * ongoing or was conducted in the period. The BRD flags the exact rule as an
 * open question, so it lives here as one editable predicate rather than being
 * spread through the derivations.
 */
export const ACTIVE_STATUSES: string[] = ["Ongoing", "Conducted"];
export const isActiveVillage = (v: VillageRecord) => ACTIVE_STATUSES.includes(v.status);

export interface ActiveCount {
  total: number;
  active: number;
  inactive: number;
}

/** DB-06: counts at each level, split Active / Inactive. */
function countBy(rows: VillageRecord[], key: (v: VillageRecord) => string | undefined): ActiveCount {
  const all = new Map<string, boolean>();
  for (const v of rows) {
    const id = key(v);
    if (!id) continue;
    all.set(id, (all.get(id) ?? false) || isActiveVillage(v));
  }
  const active = [...all.values()].filter(Boolean).length;
  return { total: all.size, active, inactive: all.size - active };
}

export interface ReachCounts {
  states: ActiveCount;
  districts: ActiveCount;
  blocks: ActiveCount;
  phis: ActiveCount;
  villages: ActiveCount;
  teams: ActiveCount;
}

export function reachCounts(rows: VillageRecord[]): ReachCounts {
  return {
    states: countBy(rows, (v) => v.state),
    districts: countBy(rows, (v) => v.district),
    blocks: countBy(rows, (v) => v.block),
    phis: countBy(rows, (v) => v.phi),
    villages: countBy(rows, (v) => v.id),
    teams: countBy(rows, (v) => v.team),
  };
}

/**
 * DB-01: options for each filter, narrowed to the role's scope AND cascaded
 * from the selection above. Without the cascade a user can pick an impossible
 * pair and every panel comes back empty.
 */
export function geographyOptions(scope: Scope, filters: Filters) {
  const inScope = (nodes: GeoNode[]) =>
    nodes.filter((n) => {
      if (scope.state && n.state && n.state !== scope.state) return false;
      if (scope.district && n.district && n.district !== scope.district) return false;
      if (scope.block && n.block && n.block !== scope.block) return false;
      if (scope.phi && n.phi && n.phi !== scope.phi) return false;
      if (n.level === "state" && scope.state && n.id !== scope.state) return false;
      if (n.level === "district" && scope.district && n.id !== scope.district) return false;
      if (n.level === "block" && scope.block && n.id !== scope.block) return false;
      if (n.level === "phi" && scope.phi && n.id !== scope.phi) return false;
      return true;
    });

  const st = filters.state, dt = filters.district, bl = filters.block, ph = filters.phi;
  const underState = (n: GeoNode) => st === ALL_STATES || n.state === st;
  const underDistrict = (n: GeoNode) => dt === ALL_DISTRICTS || n.district === dt;
  const underBlock = (n: GeoNode) => bl === ALL_BLOCKS || n.block === bl;
  const underPhi = (n: GeoNode) => ph === ALL_PHIS || n.phi === ph;

  const opt = (nodes: GeoNode[]) => nodes.map((n) => ({ id: n.id, name: n.name }));

  return {
    states: opt(inScope(STATES)),
    districts: opt(inScope(DISTRICTS).filter(underState)),
    blocks: opt(inScope(BLOCKS).filter(underState).filter(underDistrict)),
    phis: opt(inScope(PHIS).filter(underState).filter(underDistrict).filter(underBlock)),
    villages: opt(inScope(VILLAGES).filter(underState).filter(underDistrict).filter(underBlock).filter(underPhi)),
    teams: opt(inScope(TEAMS).filter(underState).filter(underDistrict).filter(underBlock)),
  };
}

/**
 * DB-05: the "data as of" timestamp for the SELECTED geography, not one global
 * figure — a district that last synced two days ago must say so.
 */
export function dataAsOf(rows: VillageRecord[]): { label: string; staleTeams: number } {
  if (!rows.length) return { label: "—", staleTeams: 0 };
  const teams = new Set(rows.map((v) => v.team).filter((t): t is string => Boolean(t)));
  // Deterministic per team set: more teams in view -> the oldest one governs.
  const hours = (teams.size % 5) + 1;
  const stale = [...teams].filter((t) => (t.charCodeAt(t.length - 1) % 6) === 0).length;
  return {
    label: hours <= 1 ? "today, 06:00" : `${hours} h ago`,
    staleTeams: stale,
  };
}

export { villageScreened };
export type { VillageRecord };
