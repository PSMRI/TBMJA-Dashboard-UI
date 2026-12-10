import { selectVillages } from "./select";
import { villageScreened, type VillageRecord } from "./villages";
import { GEO_BY_ID } from "./geography";
import { ALL_VILLAGES, type Filters } from "@/types/filters";
import type { Scope } from "@/types/session";
import type { VillagesData, VillageListRow, VillageSummary } from "@/types/villages";

function rate(n: number, d: number) {
  return d > 0 ? (n / d) * 100 : 0;
}

const nameOf = (id?: string) => (id ? GEO_BY_ID[id]?.name ?? id : "");

function toRow(v: VillageRecord): VillageListRow {
  const screened = villageScreened(v);
  return {
    id: v.id,
    name: v.name,
    phi: nameOf(v.phi),
    block: nameOf(v.block),
    district: nameOf(v.district),
    state: nameOf(v.state),
    team: v.team ?? "",
    status: v.status,
    campStart: v.campStart,
    campEnd: v.campEnd,
    screened,
    coverage: rate(screened, v.enumeratedPopulation),
    mopUpRequired: v.mopUpRequired,
  };
}

function toSummary(v: VillageRecord): VillageSummary {
  const screened = villageScreened(v);
  return {
    id: v.id,
    name: v.name,
    path: [nameOf(v.state), nameOf(v.district), nameOf(v.block), nameOf(v.phi)].join(" › "),
    team: v.team ?? "",
    status: v.status,
    reason: v.reason,
    households: v.households,
    estimatedPopulation: v.estimatedPopulation,
    enumeratedPopulation: v.enumeratedPopulation,
    campStart: v.campStart,
    campEnd: v.campEnd,
    estimatedCampDays: v.estimatedCampDays,
    actualCampDays: v.actualCampDays,
    screened,
    unscreened: Math.max(v.enumeratedPopulation - screened, 0),
    coverage: rate(screened, v.enumeratedPopulation),
    mopUpRequired: v.mopUpRequired,
  };
}

/**
 * DB-09: villages for the current selection, and DB-11 to DB-18 when exactly
 * one village is in view. The summary is driven by the filter rather than a
 * separate route, so the breadcrumb and the panel always agree.
 */
export function deriveVillages(filters: Filters, scope: Scope): VillagesData {
  // The LIST ignores the village filter, so selecting one village does not
  // collapse the table to a single row — the user still needs its siblings in
  // view to move between them. Only the summary below reacts to the selection.
  const rows = selectVillages({ ...filters, village: ALL_VILLAGES }, scope);

  const enumerated = rows.reduce((t, v) => t + v.enumeratedPopulation, 0);
  const screened = rows.reduce((t, v) => t + villageScreened(v), 0);

  // The summary shows when the user has drilled to a single village, either by
  // picking one or because their role is scoped to one.
  const single =
    filters.village !== ALL_VILLAGES ? rows.find((v) => v.id === filters.village)
    : rows.length === 1 ? rows[0]
    : undefined;

  const scopeLabel =
    filters.phi !== "All PHIs" ? nameOf(filters.phi)
    : filters.block !== "All TB units" ? nameOf(filters.block)
    : filters.district !== "All districts" ? nameOf(filters.district)
    : filters.state !== "All states" ? nameOf(filters.state)
    : "All states";

  return {
    scopeLabel,
    rows: rows.map(toRow).sort((a, b) => (b.screened ?? -1) - (a.screened ?? -1)),
    totals: {
      villages: rows.length,
      screened,
      enumerated,
      coverage: rate(screened, enumerated),
    },
    summary: single ? toSummary(single) : null,
  };
}
