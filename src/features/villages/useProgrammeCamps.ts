"use client";

import { useProgrammeQuery } from "@/lib/hooks/useProgrammeQuery";
import { useAppSelector } from "@/lib/hooks/redux";
import { USE_API_CAMPS } from "@/lib/programme/config";
import { useGetCampsQuery, useGetVillageSummaryQuery } from "@/lib/api/endpoints/campsApi";
import { combineQueries, useSampleFallback } from "@/lib/hooks/programmeSource";
import { loadVillages } from "@/store/slices/villagesSlice";
import { campsModel } from "./campsModel";

export function useProgrammeCamps() {
  const sample = useAppSelector((state) => state.villages);
  const query = useProgrammeQuery({ enabled: USE_API_CAMPS });
  const camps = useGetCampsQuery(query.context, { skip: query.skip });
  const village = useGetVillageSummaryQuery(query.context, { skip: query.skip || !query.context.params.village });
  useSampleFallback(USE_API_CAMPS, query, loadVillages);
  if (!USE_API_CAMPS) return { data: sample.data, status: sample.status, error: sample.error, filters: query.filters };
  const { error, ready, status } = combineQueries(query, query.context.params.village ? [camps, village] : [camps]);
  return {
    filters: query.filters, error,
    data: ready ? campsModel(camps.currentData!, query.filters, query.context.params.village ? village.currentData : undefined) : null,
    status,
  };
}
