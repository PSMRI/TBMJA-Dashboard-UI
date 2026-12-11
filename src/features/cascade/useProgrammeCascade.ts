"use client";

import { useMemo } from "react";
import { useAppSelector } from "@/lib/hooks/redux";
import { useProgrammeQuery } from "@/lib/hooks/useProgrammeQuery";
import { USE_API_DASHBOARD } from "@/lib/programme/config";
import { useGetBreakdownQuery, useGetIndicatorsQuery, useGetOutcomesQuery, useGetUnscreenedQuery } from "@/lib/api/endpoints/dashboardApi";
import { combineQueries, useSampleFallback } from "@/lib/hooks/programmeSource";
import { loadCascade } from "@/store/slices/cascadeSlice";
import { cascadeModel } from "./cascadeModel";

export function useProgrammeCascade() {
  const sample = useAppSelector((state) => state.cascade);
  const query = useProgrammeQuery({ enabled: USE_API_DASHBOARD });
  const options = { skip: query.skip };
  const outcomes = useGetOutcomesQuery(query.context, options);
  const unscreened = useGetUnscreenedQuery(query.context, options);
  const indicators = useGetIndicatorsQuery(query.context, options);
  // The summary table is always district-wise, whichever level the filters are on.
  const { params, sessionKey } = query.context;
  const districtContext = useMemo(() => ({ params: { ...params, level: "district" }, sessionKey }), [params, sessionKey]);
  const districts = useGetBreakdownQuery(districtContext, options);
  useSampleFallback(USE_API_DASHBOARD, query, loadCascade);
  if (!USE_API_DASHBOARD) return { data: sample.data, status: sample.status, error: sample.error, partialError: null };
  const { error, ready, status, partialError } = combineQueries(query, [outcomes], [unscreened, districts, indicators]);
  return {
    data: ready ? cascadeModel(outcomes.currentData!, { unscreened: unscreened.currentData, districts: districts.currentData, indicators: indicators.currentData }) : null,
    status, error, partialError,
  };
}
