import { GEOGRAPHY_FIELDS } from "@/lib/programme/geography";
import type { Camp, CampsData, MopUpVillage, VillageCampData } from "../contracts/camps";
import { count, identifier, nullableCount, optionalCount, optionalText, record, reportingPeriod as period } from "./validation";

export function parseCamps(raw: unknown): CampsData {
  const data = record(raw, "camps");
  const summary = record(data.summary, "summary");
  const sync = record(data.sync, "sync");
  if (!Array.isArray(data.camps)) throw new Error("Invalid API response: camps must be a list.");
  const ids = new Set<string>();
  const camps = data.camps.map((value): Camp => {
    const row = record(value, "camp");
    const id = identifier(row.id, "camp.id");
    if (!id || ids.has(id) || typeof row.status !== "string" || typeof row.statusLabel !== "string") {
      throw new Error("Invalid API response: camps need unique IDs and a status.");
    }
    ids.add(id);
    const selection = {} as Camp["selection"];
    const names: Camp["names"] = {};
    for (const { field, parameter, all } of GEOGRAPHY_FIELDS) {
      selection[field] = identifier(row[`${parameter}Id`], `camp.${parameter}Id`) || all;
      if (typeof row[`${parameter}Name`] === "string") names[field] = row[`${parameter}Name`] as string;
    }
    if (!identifier(row.villageId, "camp.villageId")) throw new Error("Invalid API response: camp needs a village ID.");
    const campSync = row.sync == null ? {} : record(row.sync, "camp.sync");
    return {
      id, selection, names, status: row.status, statusLabel: row.statusLabel,
      startDate: optionalText(row.startDate), endDate: optionalText(row.endDate),
      days: nullableCount(row.days, "camp.days"), people: count(row.people, "camp.people"),
      lastSyncAt: optionalText(campSync.teamLastSyncAt),
      screened: optionalCount(row.screened), enumerated: optionalCount(row.enumerated),
      mopUpRequired: typeof row.mopUpRequired === "boolean" ? row.mopUpRequired : null,
    };
  });
  const mopUpVillages = Array.isArray(data.mopUpVillages)
    ? data.mopUpVillages.flatMap((value): MopUpVillage[] => {
      const row = record(value, "mopUpVillage");
      const id = identifier(row.villageId, "mopUpVillage.villageId");
      const name = optionalText(row.villageName);
      return id && name ? [{ id, name, enumerated: optionalCount(row.enumerated) ?? 0, screened: optionalCount(row.screened) ?? 0, coverage: typeof row.coverage === "number" && row.coverage >= 0 ? row.coverage : null }] : [];
    })
    : null;
  return {
    camps, mopUpVillages, period: period(data.period),
    summary: {
      total: count(summary.total, "summary.total"), conducted: count(summary.conducted, "summary.conducted"),
      ongoing: count(summary.ongoing, "summary.ongoing"), villages: count(summary.villages, "summary.villages"),
      teams: count(summary.teams, "summary.teams"), people: count(summary.people, "summary.people"),
      mopUp: optionalCount(summary.mopUp), mopUpThreshold: optionalCount(summary.mopUpThreshold),
    },
    sync: {
      lastSyncAt: optionalText(sync.lastSyncAt), oldestTeamSyncAt: optionalText(sync.oldestTeamSyncAt),
      teamsNeverSynced: nullableCount(sync.teamsNeverSynced, "teamsNeverSynced"), staleCamps: nullableCount(sync.staleCamps, "staleCamps"),
      staleTeams: optionalCount(sync.staleTeams),
      staleTeamIds: Array.isArray(sync.staleTeamIds) ? sync.staleTeamIds.flatMap((id) => typeof id === "string" || typeof id === "number" ? [String(id)] : []) : null,
      staleHours: optionalCount(sync.staleHours),
    },
  };
}

export function parseVillageCamp(raw: unknown): VillageCampData {
  const data = record(raw, "village summary");
  const village = record(data.village, "village");
  const camp = record(data.camp, "camp");
  const population = record(data.population, "population");
  const id = identifier(village.villageId, "villageId");
  if (!id || typeof village.villageName !== "string" || typeof camp.status !== "string" || typeof camp.statusLabel !== "string" || !Array.isArray(camp.teams)) {
    throw new Error("Invalid API response: village summary needs an identity, status and teams.");
  }
  return {
    id, name: village.villageName,
    path: [village.stateName, village.districtName, village.tuName, village.facilityName].filter((part) => typeof part === "string").join(" › "),
    period: period(data.period),
    teams: camp.teams.map((value) => {
      const team = record(value, "team");
      const id = identifier(team.id, "team.id");
      if (!id || typeof team.name !== "string") throw new Error("Invalid API response: team needs an ID and name.");
      return { id, name: team.name };
    }),
    camp: {
      status: camp.status, statusLabel: camp.statusLabel,
      startDate: optionalText(camp.startDate), endDate: optionalText(camp.endDate), lastVisitDate: optionalText(camp.lastVisitDate),
      actualDays: nullableCount(camp.actualDays, "actualDays"), estimatedDays: nullableCount(camp.estimatedDays, "estimatedDays"),
      reason: optionalText(camp.reasonNotConducted), peopleSeen: count(camp.peopleSeen, "peopleSeen"),
    },
    households: nullableCount(data.households, "households"),
    population: {
      estimated: nullableCount(population.estimated, "population.estimated"),
      enumerated: count(population.enumerated, "population.enumerated"), screened: count(population.screened, "population.screened"),
      unscreened: count(population.unscreened, "population.unscreened"),
    },
  };
}
