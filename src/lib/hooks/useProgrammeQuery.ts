"use client";

import { useMemo } from "react";
import { usePathname } from "next/navigation";
import { useAppSelector } from "./redux";
import { PROGRAMME_START_DATE } from "@/lib/programme/config";
import { filterProfileFor } from "@/lib/programme/filterProfiles";
import { reportingDay, toApiFilterParams, withDateBasis } from "@/lib/programme/queryParams";
import type { ApiQueryParams } from "@/lib/api/queryParams";

/** Shared query identity for features using the programme geography/date filters. */
export function useProgrammeQuery({ enabled = true }: { enabled?: boolean } = {}) {
  const filters = useAppSelector((state) => state.filters);
  const session = useAppSelector((state) => state.auth.session);
  const today = reportingDay();
  const profile = filterProfileFor(usePathname());
  const { params, validationError } = useMemo<{ params: ApiQueryParams; validationError: string | null }>(() => {
    try {
      // A screen without period buttons uses the API's default dates unless a From/To range was chosen, so a period picked on another screen never leaks in.
      const period = profile.periods.length === 0 && filters.period !== "Custom" ? "This cycle" : filters.period;
      const params = toApiFilterParams({ ...filters, period }, today, PROGRAMME_START_DATE);
      return { params: profile.dateBasis ? withDateBasis(params, filters.dateBasis) : params, validationError: null };
    } catch (error) { return { params: {}, validationError: error instanceof Error ? error.message : "Invalid filters." }; }
  }, [filters, today, profile]);
  return {
    filters, session, today, validationError,
    context: { params, sessionKey: session?.userId ?? "" },
    // Each feature chooses its own source; geography mode must not gate other modules.
    skip: !enabled || !session || Boolean(validationError),
  };
}
