"use client";

import { useMemo, useState } from "react";
import { useAppSelector } from "@/lib/hooks/redux";
import { useDebouncedValue } from "@/lib/hooks/useDebouncedValue";
import { useProgrammeQuery } from "@/lib/hooks/useProgrammeQuery";
import { USE_API_DASHBOARD } from "@/lib/programme/config";
import { apiErrorMessage } from "@/lib/api/errors";
import { useExportBeneficiariesMutation, useGetBeneficiariesQuery } from "@/lib/api/endpoints/beneficiaryApi";
import { combineQueries, useSampleFallback } from "@/lib/hooks/programmeSource";
import { saveTextFile } from "@/lib/utils/download";
import { loadBeneficiaries } from "@/store/slices/beneficiariesSlice";
import { beneficiariesModel } from "./beneficiariesModel";

/** Everything the Beneficiaries screen needs: the list, its search/chip/page controls and the CSV export. */
export function useProgrammeBeneficiaries() {
  const sample = useAppSelector((state) => state.beneficiaries);
  const query = useProgrammeQuery({ enabled: USE_API_DASHBOARD });
  const [view, setViewState] = useState<string | null>(null);
  const [search, setSearchState] = useState("");
  const [pageState, setPageState] = useState({ key: "", page: 0 });
  const q = useDebouncedValue(search.trim(), 300);
  const { params, sessionKey } = query.context;
  // Any change to the filters, search or chip returns to the first page without an effect.
  const key = JSON.stringify([params, view, q]);
  const page = pageState.key === key ? pageState.page : 0;
  const args = useMemo(() => ({ params, sessionKey, q, view, page }), [params, sessionKey, q, view, page]);
  const list = useGetBeneficiariesQuery(args, { skip: query.skip });
  const [runExport, exportResult] = useExportBeneficiariesMutation();
  useSampleFallback(USE_API_DASHBOARD, query, loadBeneficiaries);

  if (!USE_API_DASHBOARD) {
    // Demo mode keeps its original behaviour: the search narrows the sample rows; chips and export do nothing.
    const term = search.trim().toLowerCase();
    const data = sample.data && term ? {
      ...sample.data,
      rows: sample.data.rows.filter((r) => r.beneficiaryId.includes(term) || r.village.toLowerCase().includes(term) || r.tu.toLowerCase().includes(term)),
    } : sample.data;
    return {
      data, status: sample.status, error: sample.error, fetching: false, search, setSearch: setSearchState,
      view: view ?? sample.data?.chips[0]?.id ?? null, setView: setViewState, page: 0, pages: null, setPage: () => undefined,
      exportCsv: null, exporting: false, exportError: null,
    };
  }

  const { error } = combineQueries(query, [list]);
  // Keep the previous rows on screen while the next page, search or chip loads.
  const current = list.currentData ?? list.data;
  return {
    data: current ? beneficiariesModel(current) : null,
    status: error ? "failed" as const : current ? "succeeded" as const : "loading" as const,
    error, fetching: list.isFetching,
    search, setSearch: setSearchState,
    view: view ?? current?.chips[0]?.id ?? null, setView: setViewState,
    page, pages: current?.pages ?? null, setPage: (next: number) => setPageState({ key, page: next }),
    exportCsv: async () => {
      const file = await runExport({ params, sessionKey, q, view }).unwrap();
      saveTextFile(file, "beneficiaries.csv");
    },
    exporting: exportResult.isLoading,
    exportError: exportResult.isError ? apiErrorMessage(exportResult.error) : null,
  };
}
