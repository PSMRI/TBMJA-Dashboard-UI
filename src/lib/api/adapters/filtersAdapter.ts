import type { FilterOption, ProgrammeFilterData } from "../contracts/filters";
import { GEOGRAPHY_FIELDS } from "@/lib/programme/geography";
import { record as object, identifier as id } from "./validation";

export function parseOptions(value: unknown, label: string): FilterOption[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) throw new Error(`Invalid filter response: ${label} must be a list.`);
  const ids = new Set<string>();
  return value.map((item) => {
    const row = object(item, label);
    const optionId = id(row.id, `${label}.id`);
    if (!optionId || typeof row.name !== "string" || !row.name.trim()) {
      throw new Error(`Invalid filter response: ${label} entries need an id and name.`);
    }
    if (ids.has(optionId)) throw new Error(`Invalid filter response: ${label} contains duplicate IDs.`);
    ids.add(optionId);
    return { id: optionId, name: row.name };
  });
}

/**
 * Boundary for Java's state/district/tu/facility/village/team naming.
 * The report truncates the main option lists. Accept explicit lists either in
 * `options` or at the root, and fail visibly if neither representation exists.
 * Do not silently turn an unknown response contract into empty dropdowns.
 */
export function parseGeographyOptions(raw: unknown): ProgrammeFilterData["options"] {
  const response = object(raw, "response");
  const lists = response.options === undefined ? response : object(response.options, "options");
  const listKeys = {
    states: ["states", "state"], districts: ["districts", "district"],
    blocks: ["tus", "tu", "blocks"], phis: ["facilities", "facility", "phis"],
    villages: ["villages", "village"], teams: ["teams", "team"],
  } as const;

  let recognized = false;
  const result = {} as ProgrammeFilterData["options"];
  for (const [field, keys] of Object.entries(listKeys)) {
    const value = keys.map((key) => lists[key]).find((entry) => entry != null);
    if (Array.isArray(value)) recognized = true;
    result[field as keyof typeof result] = parseOptions(value, keys[0]);
  }
  if (!recognized) {
    throw new Error("Invalid filter response: geography option lists are missing. The full API response contract is required.");
  }
  return result;
}

export function parseSuggestions(raw: unknown): FilterOption[] {
  const options = object(raw, "suggestions").options;
  if (!Array.isArray(options)) throw new Error("Invalid API response: suggestions.options must be a list.");
  return parseOptions(options, "suggestions.options");
}

export function parseFiltersResponse(raw: unknown): ProgrammeFilterData {
  const response = object(raw, "response");
  const applied = object(response.applied, "applied");
  const names = object(response.names, "names");
  const period = object(response.period, "period");

  const selected = {} as ProgrammeFilterData["applied"];
  const labels: ProgrammeFilterData["names"] = {};
  for (const { field, parameter, all } of GEOGRAPHY_FIELDS) {
    selected[field] = id(applied[parameter], `applied.${parameter}`) || all;
    if (typeof names[parameter] === "string") labels[field] = names[parameter] as string;
  }
  const asOf = response.dataAsOf == null ? {} : object(response.dataAsOf, "dataAsOf");
  return {
    options: parseGeographyOptions(response),
    applied: selected,
    names: labels,
    period: {
      from: typeof period.from === "string" ? period.from : null,
      to: typeof period.to === "string" ? period.to : null,
    },
    dataAsOf: typeof asOf.at === "string" ? asOf.at : null,
  };
}
