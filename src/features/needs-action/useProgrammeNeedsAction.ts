"use client";

import { useMemo } from "react";
import { useAppSelector } from "@/lib/hooks/redux";
import { useProgrammeQuery } from "@/lib/hooks/useProgrammeQuery";
import { PROGRAMME_START_DATE, USE_API_DASHBOARD } from "@/lib/programme/config";
import { toApiFilterParams } from "@/lib/programme/queryParams";
import { useGetFollowupQuery } from "@/lib/api/endpoints/dashboardApi";
import { combineQueries, useSampleFallback } from "@/lib/hooks/programmeSource";
import { loadNeedsAction } from "@/store/slices/needsActionSlice";
import { needsActionModel } from "./needsActionModel";

/** "2026-12-10 17:01:00" → "10 Dec, 17:01". */
function refreshedLabel(value: string | null) {
  const match = value?.match(/^\d{4}-(\d{2})-(\d{2})[ T](\d{2}:\d{2})/);
  return match ? `${Number(match[2])} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][Number(match[1]) - 1]}, ${match[3]}` : null;
}

export function useProgrammeNeedsAction() {
  const sample = useAppSelector((state) => state.needsAction);
  const query = useProgrammeQuery({ enabled: USE_API_DASHBOARD });
  const { filters, session, today } = query;
  // Open items: the geography filters apply, the period buttons never narrow them.
  const context = useMemo(() => ({
    params: toApiFilterParams({ ...filters, period: "This cycle" }, today, PROGRAMME_START_DATE),
    sessionKey: session?.userId ?? "",
  }), [filters, today, session]);
  const skip = !USE_API_DASHBOARD || !session;
  const result = useGetFollowupQuery(context, { skip });
  useSampleFallback(USE_API_DASHBOARD, query, loadNeedsAction);
  if (!USE_API_DASHBOARD) return { data: sample.data, status: sample.status, error: sample.error, refreshedAt: null };
  const { error, ready, status } = combineQueries({ skip, validationError: null }, [result]);
  return {
    data: ready ? needsActionModel(result.currentData!) : null, status, error,
    refreshedAt: refreshedLabel(result.currentData?.reportingAsOf ?? null),
  };
}
