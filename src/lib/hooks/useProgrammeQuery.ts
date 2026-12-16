"use client";

import { useMemo } from "react";
import { usePathname } from "next/navigation";
import { useAppSelector } from "./redux";
import { PROGRAMME_START_DATE } from "@/lib/programme/config";
import { filterProfileFor } from "@/lib/programme/filterProfiles";
import { reportingDay, toApiFilterParams, withDateBasis } from "@/lib/programme/queryParams";
import type { ApiQueryParams } from "@/lib/api/queryParams";

/** Shared query identity for features using the programme geography/date filters. */
/** `path` fixes which screen's filter profile applies; by default it is the current route. */
export function useProgrammeQuery({ enabled = true, path }: { enabled?: boolean; path?: string } = {}) {
  const filters = useAppSelector((state) => state.filters);
  const session = useAppSelector((state) => state.auth.session);
  const today = reportingDay();
  const pathname = usePathname();
  const profile = filterProfileFor(path ?? pathname);
  // A screen without period buttons uses the API's default dates unless a From/To range was chosen, so a period picked on another screen never leaks in.
  const period = profile.periods.length === 0 && filters.period !== "Custom" ? "This cycle" : filters.period;
  const effectiveFilters = useMemo(() => ({ ...filters, period }), [filters, period]);
  const { params, validationError } = useMemo<{ params: ApiQueryParams; validationError: string | null }>(() => {
    try {
      const params = toApiFilterParams(effectiveFilters, today, PROGRAMME_START_DATE);
      return { params: profile.dateBasis ? withDateBasis(params, filters.dateBasis) : params, validationError: null };
    } catch (error) { return { params: {}, validationError: error instanceof Error ? error.message : "Invalid filters." }; }
  }, [effectiveFilters, filters.dateBasis, today, profile]);
  return {
    filters, effectiveFilters, session, today, validationError,
    context: { params, sessionKey: session?.userId ?? "" },
    // Each feature chooses its own source; geography mode must not gate other modules.
    skip: !enabled || !session || Boolean(validationError),
  };
}
