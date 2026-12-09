import type { GeographyField, SelectedGeography } from "@/types/filters";
export interface FilterOption { id: string; name: string }
export interface GeographyOptions {
  states: FilterOption[];
  districts: FilterOption[];
  blocks: FilterOption[];
  phis: FilterOption[];
  villages: FilterOption[];
  teams: FilterOption[];
}

/** Normalized once at the API boundary, shared by every filter consumer. */
export interface ProgrammeFilterData {
  options: GeographyOptions;
  applied: SelectedGeography;
  names: Partial<Record<GeographyField, string>>;
  period: { from: string | null; to: string | null };
  dataAsOf: string | null;
}
