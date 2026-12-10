"use client";

import { useAppSelector } from "@/lib/hooks/redux";
import { useProgrammeQuery } from "@/lib/hooks/useProgrammeQuery";
import { USE_API_DASHBOARD } from "@/lib/programme/config";
import { programmeScopeLabel } from "@/lib/programme/geography";
import { filtersApi } from "@/lib/api/endpoints/filtersApi";
import { useGetMatrixQuery, useGetUnscreenedQuery } from "@/lib/api/endpoints/dashboardApi";
import { combineQueries, useSampleFallback } from "@/lib/hooks/programmeSource";
import { loadMatrix } from "@/store/slices/matrixSlice";
import { matrixModel } from "./matrixModel";

export function useProgrammeMatrix() {
  const sample = useAppSelector((state) => state.matrix);
  const query = useProgrammeQuery({ enabled: USE_API_DASHBOARD });
  const names = filtersApi.endpoints.getFilters.useQueryState(query.context).currentData?.names;
  const matrix = useGetMatrixQuery(query.context, { skip: query.skip });
  const unscreened = useGetUnscreenedQuery(query.context, { skip: query.skip });
  useSampleFallback(USE_API_DASHBOARD, query, loadMatrix);
  if (!USE_API_DASHBOARD) return sample;
  const { error, ready, status } = combineQueries(query, [matrix, unscreened]);
  return {
    data: ready ? matrixModel(matrix.currentData!, unscreened.currentData!, programmeScopeLabel(query.filters, names)) : null,
    status, error,
  };
}
