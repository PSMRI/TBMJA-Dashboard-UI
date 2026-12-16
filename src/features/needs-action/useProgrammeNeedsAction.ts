"use client";

import { useAppSelector } from "@/lib/hooks/redux";
import { useProgrammeQuery } from "@/lib/hooks/useProgrammeQuery";
import { USE_API_CAMPS, USE_API_DASHBOARD } from "@/lib/programme/config";
import { useGetFollowupQuery } from "@/lib/api/endpoints/dashboardApi";
import { useGetCampsQuery } from "@/lib/api/endpoints/campsApi";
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
  // Always the Needs action profile: the tab badge in the layout reads this on every page and must not vary with the route.
  const query = useProgrammeQuery({ enabled: USE_API_DASHBOARD, path: "/needs-action" });
  // Open items: the shared query applies the geography, the date basis and any chosen range.
  const { context, skip } = query;
  const result = useGetFollowupQuery(context, { skip });
  // Optional: a failure here leaves only the mop-up and stale-team panels unavailable, and is reported.
  const camps = useGetCampsQuery(context, { skip: skip || !USE_API_CAMPS });
  useSampleFallback(USE_API_DASHBOARD, query, loadNeedsAction);
  if (!USE_API_DASHBOARD) return { data: sample.data, status: sample.status, error: sample.error, refreshedAt: null, context, partialError: null };
  const { error, ready, status, partialError } = combineQueries({ skip, validationError: query.validationError }, [result], [camps]);
  return {
    data: ready ? needsActionModel(result.currentData!, camps.currentData) : null, status, error, partialError,
    refreshedAt: refreshedLabel(result.currentData?.reportingAsOf ?? null), context,
  };
}
