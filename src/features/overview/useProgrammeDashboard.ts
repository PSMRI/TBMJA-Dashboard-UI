"use client";

import { useProgrammeQuery } from "@/lib/hooks/useProgrammeQuery";
import { useGetCampsQuery } from "@/lib/api/endpoints/campsApi";
import { useGetAnalysisQuery, useGetBreakdownQuery, useGetIndicatorsQuery, useGetOutcomesQuery, useGetUnscreenedQuery, useGetWeeklyQuery } from "@/lib/api/endpoints/dashboardApi";
import { combineQueries } from "@/lib/hooks/programmeSource";
import type { LiveStatus } from "@/types/live";
import { dashboardModel } from "./dashboardModel";

export function useProgrammeDashboard() {
  const query = useProgrammeQuery();
  const options = { skip: query.skip };
  const outcomes = useGetOutcomesQuery(query.context, options);
  const indicators = useGetIndicatorsQuery(query.context, options);
  const weekly = useGetWeeklyQuery(query.context, options);
  const unscreened = useGetUnscreenedQuery(query.context, options);
  const analysis = useGetAnalysisQuery(query.context, options);
  const breakdown = useGetBreakdownQuery(query.context, options);
  const camps = useGetCampsQuery(query.context, { skip: query.skip });
  const { error, ready, status, partialError } = combineQueries(query, [outcomes], [indicators, weekly, unscreened, analysis, breakdown, camps]);
  const live: LiveStatus = { state: "live", fetchedAt: outcomes.fulfilledTimeStamp ? new Date(outcomes.fulfilledTimeStamp).toLocaleTimeString("en-IN") : "—" };
  return {
    data: ready ? dashboardModel(outcomes.currentData!, query.filters, {
      indicators: indicators.currentData, weekly: weekly.currentData, unscreened: unscreened.currentData,
      analysis: analysis.currentData, breakdown: breakdown.currentData, camps: camps.currentData,
    }) : null,
    status, error, live, partialError,
  };
}
