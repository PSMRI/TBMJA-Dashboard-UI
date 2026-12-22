"use client";

import { useProgrammeQuery } from "@/lib/hooks/useProgrammeQuery";
import { useGetIndicatorsQuery } from "@/lib/api/endpoints/dashboardApi";
import { combineQueries } from "@/lib/hooks/programmeSource";
import { indicatorsModel } from "./indicatorsModel";

export function useProgrammeIndicators() {
  const query = useProgrammeQuery();
  const { context, skip, validationError } = query;
  // Same filters and period buttons as every other page; "This cycle" sends no dates and the API picks its default range.
  const result = useGetIndicatorsQuery(context, { skip });
  const { error, ready, status } = combineQueries({ skip, validationError }, [result]);
  return { data: ready ? indicatorsModel(result.currentData!) : null, status, error, context };
}
