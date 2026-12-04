import { selectVillages } from "./select";
import { totalsFor } from "./deriveOverview";
import type { VillageRecord } from "./villages";
import type { Filters } from "@/types/filters";
import type { Scope } from "@/types/session";

/**
 * Bridges the pre-FR-1 derivations (which were written against district rows)
 * onto the new village-level dataset. Each "district" here is one village's
 * roll-up, so the existing aggregate maths keeps working unchanged.
 */
export interface LegacyRow {
  state: string;
  district: string;
  tus: string[];
  enumerated: number;
  screened: number;
  cxrDone: number;
  abnormalCxr: number;
  symptomatic: number;
  presumptive: number;
  sputumCollected: number;
  naatTested: number;
  dsConfirmed: number;
  drTb: number;
  clinical: number;
  treated: number;
  rifTested: number;
  drTbTreated: number;
  fieldDays: number;
  households: number;
  villages: number;
  blockTeams: number;
  openDiagnosedNotTreated: number;
  openRrMdrNotStarted: number;
  openNaatPending: number;
  openFollowupOverdue: number;
}

export function selectDistricts(filters: Filters, scope: Scope): LegacyRow[] {
  const byDistrict = new Map<string, VillageRecord[]>();
  for (const v of selectVillages(filters, scope)) {
    byDistrict.set(v.district!, [...(byDistrict.get(v.district!) ?? []), v]);
  }

  return [...byDistrict.entries()].map(([district, vs]) => {
    const t = totalsFor(vs);
    const presumptive = Math.round(t.screened * 0.094);
    const sputum = Math.round(presumptive * 0.939);
    const naat = t.truenatDone;
    const detected = Math.round(naat * 0.045) + Math.round(presumptive * 0.012);
    const ds = Math.round(detected * 0.73);
    const dr = Math.round(detected * 0.04);
    const treated = Math.round(detected * 0.869);
    return {
      state: vs[0].state!,
      district,
      tus: [...new Set(vs.map((v) => v.block!))],
      enumerated: t.enumerated,
      screened: t.screened,
      cxrDone: t.cxrDone,
      abnormalCxr: Math.round(t.cxrDone * 0.065),
      symptomatic: Math.round(presumptive * 0.53),
      presumptive,
      sputumCollected: sputum,
      naatTested: naat,
      dsConfirmed: ds,
      drTb: dr,
      clinical: detected - ds - dr,
      treated,
      rifTested: Math.round((ds + dr) * 0.935),
      drTbTreated: Math.round(dr * 0.79),
      fieldDays: t.campDays,
      households: t.households,
      villages: vs.length,
      blockTeams: new Set(vs.map((v) => v.team)).size,
      openDiagnosedNotTreated: Math.max(detected - treated, 0),
      openRrMdrNotStarted: Math.round(dr * 0.22),
      openNaatPending: Math.max(sputum - naat, 0),
      openFollowupOverdue: Math.round(treated * 0.095),
    };
  });
}

export type { LegacyRow as DistrictRecord };

/** Period multipliers and quarter constants used by the pre-FR-1 derivations. */
export const PERIOD_FACTOR: Record<string, number> = {
  "Last 7 days": 0.16,
  "This month": 0.42,
  "This cycle": 1,
  "Since launch": 1,
  Custom: 0.6,
};

/** Day 56 of a 92-day quarter: an even pace would be here by today. */
export const QUARTER_DAYS_ELAPSED = 56;
export const QUARTER_DAYS_TOTAL = 92;
export const EXPECTED_TODAY_PCT = (QUARTER_DAYS_ELAPSED / QUARTER_DAYS_TOTAL) * 100;
