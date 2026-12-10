import { count, identifier, optionalText, record } from "./validation";
import { GEOGRAPHY_FIELDS } from "@/lib/programme/geography";
import type { GeographyLevel } from "@/types/filters";
import type { GeographyList, GeographyRow, GeographySummary } from "../contracts/geography";

const LEVELS: readonly GeographyLevel[] = GEOGRAPHY_FIELDS.map((field) => field.parameter);
export function geographyLevel(raw: unknown): GeographyLevel {
  if (!LEVELS.includes(raw as GeographyLevel)) throw new Error("Invalid API response: unknown geography level.");
  return raw as GeographyLevel;
}

export function parseGeographySummary(raw: unknown): GeographySummary {
  const data = record(raw, "geography");
  if (!Array.isArray(data.levels)) throw new Error("Invalid API response: geography levels must be a list.");
  const sync = data.dataAsOf == null ? {} : record(data.dataAsOf, "dataAsOf");
  return {
    levels: data.levels.map((value) => {
      const row = record(value, "geography level");
      if (typeof row.l !== "string") throw new Error("Invalid API response: geography level needs a label.");
      return { level: geographyLevel(row.k), label: row.l, total: count(row.tot, "total"), active: count(row.act, "active"), inactive: count(row.inactive, "inactive") };
    }),
    dataAsOf: optionalText(sync.at), oldestSync: optionalText(sync.oldestTeamSyncAt),
    teamsNeverSynced: sync.teamsNeverSynced == null ? null : count(sync.teamsNeverSynced, "teamsNeverSynced"),
  };
}

function parseRow(value: unknown, level: GeographyLevel): GeographyRow {
  const row = record(value, "geography row");
  const id = identifier(row.id, "row.id");
  if (!id || typeof row.name !== "string" || typeof row.active !== "boolean") throw new Error("Invalid API response: location needs an id, name and active status.");
  const drill = row.drill == null ? {} : record(row.drill, "drill");
  const query = drill.query == null ? {} : record(drill.query, "drill.query");
  const selection = {} as GeographyRow["selection"];
  for (const { field, parameter, all } of GEOGRAPHY_FIELDS) {
    selection[field] = identifier(query[parameter] ?? row[`${parameter}Id`] ?? (parameter === level ? id : undefined), parameter) || all;
  }
  return {
    id, name: row.name, active: row.active,
    path: [row.stateName, row.districtName, row.tuName, row.facilityName].filter((part) => typeof part === "string").join(" › "),
    campStatus: optionalText(row.campStatusLabel) ?? optionalText(row.campStatus),
    start: optionalText(row.campStartDate), end: optionalText(row.campEndDate),
    screened: row.screened == null ? null : count(row.screened, "screened"),
    selection,
  };
}

export function parseGeographyList(raw: unknown): GeographyList {
  const data = record(raw, "geography list");
  const level = geographyLevel(data.level);
  const paging = record(data.paging, "paging");
  if (!Array.isArray(data.rows) || typeof paging.hasMore !== "boolean") throw new Error("Invalid API response: geography list needs rows and pagination.");
  const page = count(paging.page, "page");
  if (page < 1) throw new Error("Invalid API response: geography pages start at 1.");
  return { rows: data.rows.map((value) => parseRow(value, level)), count: count(data.count, "count"), page, pages: count(paging.pages, "pages"), hasMore: paging.hasMore };
}
