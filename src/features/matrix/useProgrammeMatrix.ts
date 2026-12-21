"use client";

import { useProgrammeQuery } from "@/lib/hooks/useProgrammeQuery";
import { programmeScopeLabel } from "@/lib/programme/geography";
import { filtersApi } from "@/lib/api/endpoints/filtersApi";
import { useGetMatrixQuery, useGetUnscreenedQuery } from "@/lib/api/endpoints/dashboardApi";
import { combineQueries } from "@/lib/hooks/programmeSource";
import { matrixModel } from "./matrixModel";

export function useProgrammeMatrix() {
  const query = useProgrammeQuery();
  const names = filtersApi.endpoints.getFilters.useQueryState(query.context).currentData?.names;
  const matrix = useGetMatrixQuery(query.context, { skip: query.skip });
  const unscreened = useGetUnscreenedQuery(query.context, { skip: query.skip });
  const { error, ready, status } = combineQueries(query, [matrix, unscreened]);
  return {
    data: ready ? matrixModel(matrix.currentData!, unscreened.currentData!, programmeScopeLabel(query.filters, names)) : null,
    status, error,
  };
}
