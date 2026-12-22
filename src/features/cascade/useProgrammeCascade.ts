"use client";

import { useMemo } from "react";
import { useProgrammeQuery } from "@/lib/hooks/useProgrammeQuery";
import { useGetBreakdownQuery, useGetIndicatorsQuery, useGetOutcomesQuery, useGetUnscreenedQuery } from "@/lib/api/endpoints/dashboardApi";
import { combineQueries } from "@/lib/hooks/programmeSource";
import { cascadeModel } from "./cascadeModel";

export function useProgrammeCascade() {
  const query = useProgrammeQuery();
  const options = { skip: query.skip };
  const outcomes = useGetOutcomesQuery(query.context, options);
  const unscreened = useGetUnscreenedQuery(query.context, options);
  const indicators = useGetIndicatorsQuery(query.context, options);
  // The summary table is always district-wise, whichever level the filters are on.
  const { params, sessionKey } = query.context;
  const districtContext = useMemo(() => ({ params: { ...params, level: "district" }, sessionKey }), [params, sessionKey]);
  const districts = useGetBreakdownQuery(districtContext, options);
  const { error, ready, status, partialError } = combineQueries(query, [outcomes], [unscreened, districts, indicators]);
  return {
    data: ready ? cascadeModel(outcomes.currentData!, { unscreened: unscreened.currentData, districts: districts.currentData, indicators: indicators.currentData }) : null,
    status, error, partialError,
  };
}
