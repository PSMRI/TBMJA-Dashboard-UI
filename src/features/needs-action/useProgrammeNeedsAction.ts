"use client";

import { useProgrammeQuery } from "@/lib/hooks/useProgrammeQuery";
import { useGetFollowupQuery } from "@/lib/api/endpoints/dashboardApi";
import { useGetCampsQuery } from "@/lib/api/endpoints/campsApi";
import { combineQueries } from "@/lib/hooks/programmeSource";
import { needsActionModel } from "./needsActionModel";

/** "2026-12-10 17:01:00" → "10 Dec, 17:01". */
function refreshedLabel(value: string | null) {
  const match = value?.match(/^\d{4}-(\d{2})-(\d{2})[ T](\d{2}:\d{2})/);
  return match ? `${Number(match[2])} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][Number(match[1]) - 1]}, ${match[3]}` : null;
}

export function useProgrammeNeedsAction() {
  // Always the Needs action profile: the tab badge in the layout reads this on every page and must not vary with the route.
  const query = useProgrammeQuery({ path: "/needs-action" });
  // Open items: the shared query applies the geography, the date basis and any chosen range.
  const { context, skip } = query;
  const result = useGetFollowupQuery(context, { skip });
  // Optional: a failure here leaves only the mop-up and stale-team panels unavailable, and is reported.
  const camps = useGetCampsQuery(context, { skip });
  const { error, ready, status, partialError } = combineQueries({ skip, validationError: query.validationError }, [result], [camps]);
  return {
    data: ready ? needsActionModel(result.currentData!, camps.currentData) : null, status, error, partialError,
    refreshedAt: refreshedLabel(result.currentData?.reportingAsOf ?? null), context,
  };
}
