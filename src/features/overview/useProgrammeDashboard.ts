"use client";

import { useAppSelector } from "@/lib/hooks/redux";
import { useProgrammeQuery } from "@/lib/hooks/useProgrammeQuery";
import { USE_API_CAMPS, USE_API_DASHBOARD } from "@/lib/programme/config";
import { useGetCampsQuery } from "@/lib/api/endpoints/campsApi";
import { useGetAnalysisQuery, useGetBreakdownQuery, useGetIndicatorsQuery, useGetOutcomesQuery, useGetUnscreenedQuery, useGetWeeklyQuery } from "@/lib/api/endpoints/dashboardApi";
import { combineQueries, useSampleFallback } from "@/lib/hooks/programmeSource";
import { loadOverview } from "@/store/slices/overviewSlice";
import type { LiveStatus } from "@/types/live";
import { dashboardModel } from "./dashboardModel";

export function useProgrammeDashboard() {
  const sample = useAppSelector((state) => state.overview);
  const query = useProgrammeQuery({ enabled: USE_API_DASHBOARD });
  const options = { skip: query.skip };
  const outcomes = useGetOutcomesQuery(query.context, options);
  const indicators = useGetIndicatorsQuery(query.context, options);
  const weekly = useGetWeeklyQuery(query.context, options);
  const unscreened = useGetUnscreenedQuery(query.context, options);
  const analysis = useGetAnalysisQuery(query.context, options);
  const breakdown = useGetBreakdownQuery(query.context, options);
  const camps = useGetCampsQuery(query.context, { skip: query.skip || !USE_API_CAMPS });
  useSampleFallback(USE_API_DASHBOARD, query, loadOverview);
  if (!USE_API_DASHBOARD) return { ...sample, partialError: null };
  const { error, ready, status, partialError } = combineQueries(query, [outcomes], [indicators, weekly, unscreened, analysis, breakdown, ...(USE_API_CAMPS ? [camps] : [])]);
  const live: LiveStatus = { state: "live", fetchedAt: outcomes.fulfilledTimeStamp ? new Date(outcomes.fulfilledTimeStamp).toLocaleTimeString("en-IN") : "—" };
  return {
    data: ready ? dashboardModel(outcomes.currentData!, query.filters, {
      indicators: indicators.currentData, weekly: weekly.currentData, unscreened: unscreened.currentData,
      analysis: analysis.currentData, breakdown: breakdown.currentData, camps: USE_API_CAMPS ? camps.currentData : undefined,
    }) : null,
    status, error, live, partialError,
  };
}
