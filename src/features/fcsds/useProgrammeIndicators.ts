"use client";

import { useAppSelector } from "@/lib/hooks/redux";
import { useProgrammeQuery } from "@/lib/hooks/useProgrammeQuery";
import { USE_API_DASHBOARD } from "@/lib/programme/config";
import { useGetIndicatorsQuery } from "@/lib/api/endpoints/dashboardApi";
import { combineQueries, useSampleFallback } from "@/lib/hooks/programmeSource";
import { loadFcsds } from "@/store/slices/fcsdsSlice";
import { indicatorsModel } from "./indicatorsModel";

export function useProgrammeIndicators() {
  const sample = useAppSelector((state) => state.fcsds);
  const query = useProgrammeQuery({ enabled: USE_API_DASHBOARD });
  const result = useGetIndicatorsQuery(query.context, { skip: query.skip });
  useSampleFallback(USE_API_DASHBOARD, query, loadFcsds);
  if (!USE_API_DASHBOARD) return sample;
  const { error, ready, status } = combineQueries(query, [result]);
  return { data: ready ? indicatorsModel(result.currentData!) : null, status, error };
}
