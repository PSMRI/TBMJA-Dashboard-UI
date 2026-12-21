"use client";

import { useMemo } from "react";
import { apiErrorMessage } from "@/lib/api/errors";
import { useExportGeographyMutation } from "@/lib/api/endpoints/geographyApi";
import { saveTextFile } from "@/lib/utils/download";
import { useProgrammeQuery } from "@/lib/hooks/useProgrammeQuery";
import { useGetCampsQuery, useGetVillageSummaryQuery } from "@/lib/api/endpoints/campsApi";
import { useGetBreakdownQuery } from "@/lib/api/endpoints/dashboardApi";
import { combineQueries } from "@/lib/hooks/programmeSource";
import { campsModel } from "./campsModel";

export function useProgrammeCamps() {
  const query = useProgrammeQuery();
  const camps = useGetCampsQuery(query.context, { skip: query.skip });
  const village = useGetVillageSummaryQuery(query.context, { skip: query.skip || !query.context.params.village });
  // Coverage, screened counts and the mop-up flag per village, always village by village.
  const { params, sessionKey } = query.context;
  const villageContext = useMemo(() => ({ params: { ...params, level: "village" }, sessionKey }), [params, sessionKey]);
  const areas = useGetBreakdownQuery(villageContext, { skip: query.skip });
  const [runExport, exportResult] = useExportGeographyMutation();
  const { error, ready, status, partialError } = combineQueries(query, query.context.params.village ? [camps, village] : [camps], [areas]);
  return {
    filters: query.filters, error, partialError,
    // Every village in the chosen area, for the same filters as the list on screen. The API does not page a CSV.
    exportCsv: async () => {
      const file = await runExport({ params, sessionKey, level: "village", status: "total" }).unwrap();
      saveTextFile(file, "villages.csv");
    },
    exporting: exportResult.isLoading,
    exportError: exportResult.isError ? apiErrorMessage(exportResult.error) : null,
    data: ready ? campsModel(camps.currentData!, query.filters, query.context.params.village ? village.currentData : undefined, areas.currentData) : null,
    status,
  };
}
