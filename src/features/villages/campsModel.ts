import type { Camp, CampsData, VillageCampData } from "@/lib/api/contracts/camps";
import type { BreakdownData } from "@/lib/api/contracts/dashboard";
import type { Filters } from "@/types/filters";
import type { VillageListRow, VillageSummary, VillagesData } from "@/types/villages";

function status(label: string): VillageListRow["status"] {
  return ["Conducted", "Ongoing", "Not conducted", "Planned", "Postponed"].includes(label) ? label as VillageListRow["status"] : "—";
}

const MOP_UP_BELOW = 85;

/** Mop-up is needed when a finished camp covered under 85% of the enumerated people. */
function mopUpFor(campStatus: string, coverage: number | null): boolean | null {
  return campStatus === "CONDUCTED" && coverage !== null ? coverage < MOP_UP_BELOW : campStatus === "ONGOING" ? false : null;
}

/**
 * Mop-up after a finished camp: the API's own flag when it sends one for the village, else the 85% rule on the
 * coverage we have. A camp still running never needs it yet.
 */
function mopUp(campStatus: string, apiFlag: boolean | null, coverage: number | null): boolean | null {
  return campStatus === "CONDUCTED" && apiFlag !== null ? apiFlag : mopUpFor(campStatus, coverage);
}

export function villageSummaryModel(data: VillageCampData): VillageSummary {
  const coverage = data.population.enumerated > 0 ? data.population.screened / data.population.enumerated * 100 : null;
  return {
    id: data.id, name: data.name, path: data.path, team: data.teams.map((team) => team.name).join(", ") || "—",
    status: status(data.camp.statusLabel), reason: data.camp.reason ?? undefined,
    households: data.households, estimatedPopulation: data.population.estimated, enumeratedPopulation: data.population.enumerated,
    campStart: data.camp.startDate, campEnd: data.camp.endDate, lastVisitDate: data.camp.lastVisitDate,
    estimatedCampDays: data.camp.estimatedDays, actualCampDays: data.camp.actualDays,
    screened: data.population.screened, unscreened: data.population.unscreened, coverage,
    mopUpRequired: mopUpFor(data.camp.status, coverage),
  };
}

/** Group camps by village; never sum repeated people into screened population. */
export function campsModel(data: CampsData, filters: Filters, village?: VillageCampData, areas?: BreakdownData): VillagesData {
  // Per-village figures from the village-level breakdown, matched to the camps by village ID.
  const measured = new Map((areas?.rows ?? []).map((row) => [row.id, row]));
  const grouped = new Map<string, Camp[]>();
  for (const camp of data.camps) {
    const id = camp.selection.village;
    grouped.set(id, [...(grouped.get(id) ?? []), camp]);
  }
  const summary = village ? villageSummaryModel(village) : null;
  const rows = [...grouped.entries()].map(([id, camps]): VillageListRow => {
    const latest = [...camps].sort((a, b) => (b.endDate ?? b.startDate ?? "").localeCompare(a.endDate ?? a.startDate ?? ""))[0];
    const selected = summary?.id === id ? summary : null;
    const area = measured.get(id);
    // Figures the camps list sends for the village itself; the selected village's summary takes precedence.
    const listed = latest.screened !== null || latest.mopUpRequired !== null;
    const listedCoverage = latest.screened !== null && latest.enumerated ? latest.screened / latest.enumerated * 100 : null;
    const starts = camps.flatMap((camp) => camp.startDate ? [camp.startDate] : []).sort();
    const ends = camps.flatMap((camp) => camp.endDate ? [camp.endDate] : []).sort();
    return {
      id, name: latest.names.village ?? id, phi: latest.names.phi ?? "—", block: latest.names.block ?? "—",
      district: latest.names.district ?? "—", state: latest.names.state ?? "—",
      team: [...new Set(camps.map((camp) => camp.names.team).filter(Boolean))].join(", ") || "—",
      status: selected?.status ?? status(latest.statusLabel), campStart: selected?.campStart ?? starts[0] ?? null,
      campEnd: selected?.campEnd ?? (camps.some((camp) => camp.status === "ONGOING") ? null : ends.at(-1) ?? null),
      screened: selected?.screened ?? latest.screened ?? area?.screened ?? null,
      coverage: selected?.coverage ?? listedCoverage ?? area?.coverage ?? null,
      // Without any figures for the village, the answer stays unknown rather than guessed.
      mopUpRequired: latest.mopUpRequired
        ?? (listed || area ? mopUp(latest.status, area?.mopUpRequired ?? null, selected?.coverage ?? listedCoverage ?? area?.coverage ?? null) : null),
    };
  });
  // The selected village can have a valid summary even when no camp rows match.
  if (summary && !grouped.has(summary.id)) {
    rows.push({
      id: summary.id, name: summary.name, phi: village!.path.split(" › ").at(-1) ?? "—", block: "—", district: "—", state: "—",
      team: summary.team, status: summary.status, campStart: summary.campStart, campEnd: summary.campEnd,
      screened: summary.screened, coverage: summary.coverage, mopUpRequired: summary.mopUpRequired,
    });
  }
  const first = data.camps[0];
  const name = first ? (["phi", "block", "district", "state"] as const).find((field) => first.selection[field] === filters[field]) : undefined;
  return {
    scopeLabel: summary?.name ?? (name && first?.names[name]) ?? "All states", rows, summary,
    totals: {
      villages: data.summary.villages,
      screened: summary && rows.length === 1 ? summary.screened : areas?.totals?.screened ?? null,
      enumerated: summary && rows.length === 1 ? summary.enumeratedPopulation : areas?.totals?.enumerated ?? null,
      coverage: summary && rows.length === 1 ? summary.coverage : areas?.totals?.coverage ?? null,
    },
  };
}
