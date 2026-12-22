import type { CampStatus } from "@/lib/programme/campStatus";

/** DB-09: one row of the village list under the selected PHI. */
export interface VillageListRow {
  id: string;
  name: string;
  phi: string;
  block: string;
  district: string;
  state: string;
  team: string;
  status: CampStatus | "—";
  campStart: string | null;
  campEnd: string | null;
  screened: number | null;
  coverage: number | null;
  mopUpRequired: boolean | null;
}

/** DB-11 to DB-18: the camp summary for one village. */
export interface VillageSummary {
  id: string;
  name: string;
  path: string;
  team: string;
  status: CampStatus | "—";
  /** DB-11 — mandatory when Not conducted or Postponed. */
  reason?: string;
  households: number | null;
  estimatedPopulation: number | null;
  enumeratedPopulation: number;
  campStart: string | null;
  campEnd: string | null;
  /** The last day a team visited so far; shown while the camp is ongoing and has no end date. */
  lastVisitDate?: string | null;
  estimatedCampDays: number | null;
  actualCampDays: number | null;
  screened: number;
  unscreened: number;
  coverage: number | null;
  mopUpRequired: boolean | null;
}

export interface VillagesData {
  /** Where the list is scoped to, for the panel heading. */
  scopeLabel: string;
  rows: VillageListRow[];
  totals: {
    villages: number;
    screened: number | null;
    enumerated: number | null;
    coverage: number | null;
  };
  /** Present when a single village is selected (DB-11 to DB-18). */
  summary: VillageSummary | null;
}
