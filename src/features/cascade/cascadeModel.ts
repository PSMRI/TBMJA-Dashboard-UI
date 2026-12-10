import type { BreakdownData, UnscreenedData } from "@/lib/api/contracts/dashboard";
import type { OutcomesResponse } from "@/types/live";
import type { CascadeData } from "@/types/cascade";
import { cascadeBenchmarkRows } from "@/lib/programme/cascadeBenchmarks";

/**
 * Translates the documented API responses into the Cascade page.
 * The sex, age and monthly panels have no API yet and stay empty; they are never invented.
 */
export function cascadeModel(
  outcomes: OutcomesResponse,
  sources: { unscreened?: UnscreenedData; districts?: BreakdownData } = {},
): CascadeData {
  const o = outcomes;
  const states = new Map<string, number>();
  const rows = (sources.districts?.rows ?? []).map((row, index) => {
    const state = row.parentName ?? "";
    if (!states.has(state)) states.set(state, index);
    return { row, state };
  });
  return {
    benchmarkTable: cascadeBenchmarkRows({
      enumerated: sources.unscreened?.enumerated ?? null, screened: o.screened, symptomatic: o.symptomatic,
      cxrDone: o.cxr, cxrBase: o.cxrEligible, abnormalCxr: o.abnormalCxr,
      sputumCollected: o.sputumCollected, naatTested: o.truenat, bacConfirmed: o.conf,
      detected: o.tbDetected, rifTested: o.rif, treated: o.treated,
    }),
    bySex: [], byAge: [],
    // Keep each state's districts together (the table names a state only on its first district).
    summary: rows
      .sort((a, b) => (states.get(a.state)! - states.get(b.state)!))
      .map(({ row, state }) => ({
        state, district: row.name, enumerated: row.enumerated, screened: row.screened, coverage: row.coverage,
        cxrDone: row.cxr, abnormalCxr: row.abnormalCxr, sputum: row.sputum, naatTested: row.truenat,
        detected: row.detected, treated: row.treated,
      })),
    monthlyProgress: [],
  };
}
