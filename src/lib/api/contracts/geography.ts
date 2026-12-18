import type { ApiQueryContext } from "../queryParams";
import type { GeographyLevel, SelectedGeography } from "@/types/filters";

/** `total` asks for every unit, active or not, by name; `all` sends no status at all. */
export type GeographyStatus = "all" | "total" | "active" | "inactive";
export interface GeographyCount {
  level: GeographyLevel;
  label: string;
  total: number;
  active: number;
  inactive: number;
}
export interface GeographySummary {
  levels: GeographyCount[];
  dataAsOf: string | null;
  oldestSync: string | null;
  teamsNeverSynced: number | null;
}
export interface GeographyRow {
  id: string;
  name: string;
  active: boolean;
  path: string;
  campStatus: string | null;
  start: string | null;
  end: string | null;
  screened: number | null;
  selection: SelectedGeography;
}
export interface GeographyList {
  rows: GeographyRow[];
  count: number;
  page: number;
  pages: number;
  hasMore: boolean;
}
export interface GeographyListQuery extends ApiQueryContext {
  level: GeographyLevel;
  status: GeographyStatus;
  page: number;
  pageSize: number;
}
export type GeographyExportQuery = Omit<GeographyListQuery, "page" | "pageSize">;
