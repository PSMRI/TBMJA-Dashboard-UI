import {
  ALL_BLOCKS, ALL_DISTRICTS, ALL_PHIS, ALL_STATES, ALL_TEAMS, ALL_VILLAGES,
  type Filters, type GeographyField, type GeographyLevel, type SelectedGeography,
} from "@/types/filters";
import type { ApiQueryParams } from "@/lib/api/queryParams";

/** Suggestions are constrained only by parents, never by the value being searched. */
export function suggestionParams(params: ApiQueryParams, level: GeographyLevel, search: string): ApiQueryParams {
  const result: ApiQueryParams = { level, q: search.trim() };
  let parent = GEOGRAPHY_FIELDS.find((field) => field.parameter === level)?.parent;
  while (parent) {
    const field = GEOGRAPHY_FIELDS.find((entry) => entry.field === parent)!;
    if (params[field.parameter]) result[field.parameter] = params[field.parameter];
    parent = field.parent;
  }
  return result;
}

/** Frontend labels stay out of requests; Java uses tu and facility. */
export const GEOGRAPHY_FIELDS = [
  { field: "state", parameter: "state", all: ALL_STATES, label: "State", optionsKey: "states", parent: null },
  { field: "district", parameter: "district", all: ALL_DISTRICTS, label: "District", optionsKey: "districts", parent: "state" },
  { field: "block", parameter: "tu", all: ALL_BLOCKS, label: "TB unit", optionsKey: "blocks", parent: "district" },
  { field: "phi", parameter: "facility", all: ALL_PHIS, label: "PHI", optionsKey: "phis", parent: "block" },
  { field: "village", parameter: "village", all: ALL_VILLAGES, label: "Village", optionsKey: "villages", parent: "phi" },
  { field: "team", parameter: "team", all: ALL_TEAMS, label: "Camp team", optionsKey: "teams", parent: "block" },
] as const;

/** Reset only descendants; teams branch from TB units, independently of PHIs. */
export function selectGeography(selection: SelectedGeography, field: GeographyField, value: string): void {
  selection[field] = value;
  for (const entry of GEOGRAPHY_FIELDS) {
    let parent: GeographyField | null = entry.parent;
    while (parent) {
      if (parent === field) { selection[entry.field] = entry.all; break; }
      parent = GEOGRAPHY_FIELDS.find((candidate) => candidate.field === parent)!.parent;
    }
  }
}

/** Resolve display text from available names without using sample geography IDs. */
export function programmeScopeLabel(filters: Filters, names: Partial<SelectedGeography> = {}): string {
  const selected = GEOGRAPHY_FIELDS.filter(({ field, all }) => field !== "team" && filters[field] !== all).at(-1);
  return selected ? names[selected.field] ?? filters[selected.field] : "All states";
}
