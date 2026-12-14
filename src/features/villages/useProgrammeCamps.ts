"use client";

import { useMemo } from "react";
import { useProgrammeQuery } from "@/lib/hooks/useProgrammeQuery";
import { useAppSelector } from "@/lib/hooks/redux";
import { USE_API_CAMPS } from "@/lib/programme/config";
import { useGetCampsQuery, useGetVillageSummaryQuery } from "@/lib/api/endpoints/campsApi";
import { useGetBreakdownQuery } from "@/lib/api/endpoints/dashboardApi";
import { combineQueries, useSampleFallback } from "@/lib/hooks/programmeSource";
import { loadVillages } from "@/store/slices/villagesSlice";
import { campsModel } from "./campsModel";

export function useProgrammeCamps() {
  const sample = useAppSelector((state) => state.villages);
  const query = useProgrammeQuery({ enabled: USE_API_CAMPS });
  const camps = useGetCampsQuery(query.context, { skip: query.skip });
  const village = useGetVillageSummaryQuery(query.context, { skip: query.skip || !query.context.params.village });
  // Coverage, screened counts and the mop-up flag per village, always village by village.
  const { params, sessionKey } = query.context;
  const villageContext = useMemo(() => ({ params: { ...params, level: "village" }, sessionKey }), [params, sessionKey]);
  const areas = useGetBreakdownQuery(villageContext, { skip: query.skip });
  useSampleFallback(USE_API_CAMPS, query, loadVillages);
  if (!USE_API_CAMPS) return { data: sample.data, status: sample.status, error: sample.error, filters: query.filters, partialError: null };
  const { error, ready, status, partialError } = combineQueries(query, query.context.params.village ? [camps, village] : [camps], [areas]);
  return {
    filters: query.filters, error, partialError,
    data: ready ? campsModel(camps.currentData!, query.filters, query.context.params.village ? village.currentData : undefined, areas.currentData) : null,
    status,
  };
}
