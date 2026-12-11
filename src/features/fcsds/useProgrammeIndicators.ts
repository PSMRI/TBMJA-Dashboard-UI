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
  const { context, skip, validationError } = query;
  // Same filters and period buttons as every other page; "This cycle" sends no dates and the API picks its default range.
  const result = useGetIndicatorsQuery(context, { skip });
  useSampleFallback(USE_API_DASHBOARD, query, loadFcsds);
  if (!USE_API_DASHBOARD) return { ...sample, context: undefined };
  const { error, ready, status } = combineQueries({ skip, validationError }, [result]);
  return { data: ready ? indicatorsModel(result.currentData!) : null, status, error, context };
}
