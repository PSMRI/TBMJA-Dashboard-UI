"use client";

import { useProgrammeQuery } from "@/lib/hooks/useProgrammeQuery";
import { useGetGeographyQuery } from "@/lib/api/endpoints/geographyApi";
import { USE_API_CAMPS, USE_API_DASHBOARD, USE_API_FILTERS } from "@/lib/programme/config";
import { apiErrorMessage } from "@/lib/api/errors";
import type { OverviewData } from "@/types/overview";
import type { GeographyPanelProps } from "./GeographyPanel";

export type SampleReach = Pick<OverviewData, "reach" | "dataAsOf" | "staleTeams">;

/** Replace only the existing strip's values; no new cards, list or export UI. */
export function useProgrammeGeography(sample: SampleReach): GeographyPanelProps {
  const query = useProgrammeQuery({ enabled: USE_API_FILTERS });
  const result = useGetGeographyQuery(query.context, { skip: query.skip });
  if (!USE_API_FILTERS) return { reach: sample.reach, dataAsOf: sample.dataAsOf, staleTeams: sample.staleTeams };

  const error = query.validationError ?? (result.isError ? apiErrorMessage(result.error) : null);
  const data = query.validationError ? undefined : result.currentData;
  return {
    reach: sample.reach.map((row) => {
      const live = data?.levels.find((level) => level.level === row.level);
      return { level: row.level, label: row.label, total: live?.total ?? null, active: live?.active ?? null, inactive: live?.inactive ?? null };
    }),
    dataAsOf: data?.dataAsOf?.replace("T", " ") ?? (error ? "Unavailable" : "—"),
    // The geo endpoint reports never-synced teams, not the stale-team metric; the camps list does, when it is live.
    staleTeams: USE_API_DASHBOARD && USE_API_CAMPS ? sample.staleTeams : null,
    loading: result.isFetching,
    error,
  };
}
