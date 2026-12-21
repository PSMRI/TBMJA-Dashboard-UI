"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { usePageState } from "@/lib/hooks/usePageState";
import { useDebouncedValue } from "@/lib/hooks/useDebouncedValue";
import { useProgrammeQuery } from "@/lib/hooks/useProgrammeQuery";
import { apiErrorMessage } from "@/lib/api/errors";
import { useExportBeneficiariesMutation, useGetBeneficiariesQuery } from "@/lib/api/endpoints/beneficiaryApi";
import { combineQueries } from "@/lib/hooks/programmeSource";
import { saveTextFile } from "@/lib/utils/download";
import { beneficiariesModel } from "./beneficiariesModel";

/** Everything the Beneficiaries screen needs: the list, its search/chip/page controls and the CSV export. */
export function useProgrammeBeneficiaries() {
  const query = useProgrammeQuery();
  const [view, setViewState] = useState<string | null>(null);
  const [search, setSearchState] = useState("");
  const q = useDebouncedValue(search.trim(), 300);
  const { params, sessionKey } = query.context;
  // A follow-up list opened from Needs action (`?outcome=noTx`).
  const outcome = useSearchParams().get("outcome");
  // Any change to the filters, search, chip or list returns to the first page without an effect.
  const key = JSON.stringify([params, view, q, outcome]);
  const { page, setPage } = usePageState(key);
  const args = useMemo(() => ({ params, sessionKey, q, view, outcome, page }), [params, sessionKey, q, view, outcome, page]);
  const list = useGetBeneficiariesQuery(args, { skip: query.skip });
  const [runExport, exportResult] = useExportBeneficiariesMutation();
  const { error } = combineQueries(query, [list]);
  // Keep the previous rows on screen while the next page, search or chip loads.
  const current = list.currentData ?? list.data;
  return {
    data: current ? beneficiariesModel(current) : null,
    status: error ? "failed" as const : current ? "succeeded" as const : "loading" as const,
    error, fetching: list.isFetching,
    search, setSearch: setSearchState,
    view: view ?? current?.chips[0]?.id ?? null, setView: setViewState,
    page, pages: current?.pages ?? null, setPage,
    exportCsv: async () => {
      const file = await runExport({ params, sessionKey, q, view, outcome }).unwrap();
      saveTextFile(file, "beneficiaries.csv");
    },
    exporting: exportResult.isLoading, outcome,
    exportError: exportResult.isError ? apiErrorMessage(exportResult.error) : null,
  };
}
