"use client";

import { useMemo } from "react";
import { useAppSelector } from "./redux";
import { PROGRAMME_START_DATE } from "@/lib/programme/config";
import { reportingDay, toApiFilterParams } from "@/lib/programme/queryParams";
import type { ApiQueryParams } from "@/lib/api/queryParams";

/** Shared query identity for features using the programme geography/date filters. */
export function useProgrammeQuery({ enabled = true }: { enabled?: boolean } = {}) {
  const filters = useAppSelector((state) => state.filters);
  const session = useAppSelector((state) => state.auth.session);
  const today = reportingDay();
  const { params, validationError } = useMemo<{ params: ApiQueryParams; validationError: string | null }>(() => {
    try { return { params: toApiFilterParams(filters, today, PROGRAMME_START_DATE), validationError: null }; }
    catch (error) { return { params: {}, validationError: error instanceof Error ? error.message : "Invalid filters." }; }
  }, [filters, today]);
  return {
    filters, session, today, validationError,
    context: { params, sessionKey: session?.userId ?? "" },
    // Each feature chooses its own source; geography mode must not gate other modules.
    skip: !enabled || !session || Boolean(validationError),
  };
}
