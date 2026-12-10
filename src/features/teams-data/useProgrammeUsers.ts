"use client";

import { useState } from "react";
import { useProgrammeQuery } from "@/lib/hooks/useProgrammeQuery";
import { USE_API_DASHBOARD } from "@/lib/programme/config";
import { useGetAdminUsersQuery } from "@/lib/api/endpoints/adminApi";
import { combineQueries } from "@/lib/hooks/programmeSource";
import type { TeamsData } from "@/types/teams";

/**
 * The Users panel. Live mode reads `/api/admin?tab=emp` (not filtered by geography, which that API does not take);
 * demo mode keeps the sample users. The block-team status panel has no API yet and stays on sample data.
 */
export function useProgrammeUsers(sample: TeamsData | null) {
  const query = useProgrammeQuery({ enabled: USE_API_DASHBOARD });
  const [page, setPage] = useState(0);
  const list = useGetAdminUsersQuery({ params: {}, sessionKey: query.context.sessionKey, page }, { skip: query.skip });
  const { error } = combineQueries(query, [list]);
  const live = USE_API_DASHBOARD;
  const data = list.currentData ?? list.data;
  const hasMore = live && !!data && data.pages !== null && page + 1 < data.pages;
  return {
    live,
    users: live ? data?.rows ?? [] : sample?.users ?? [],
    total: live ? data?.total ?? data?.rows.length ?? 0 : sample?.totalUsers ?? 0,
    inactive: live ? null : sample?.inactiveUsers ?? 0,
    roles: live ? [] : sample?.roles ?? [],
    loading: live && !data && !error,
    error: live ? error : null,
    hasMore, loadingMore: list.isFetching && page > 0,
    loadMore: () => setPage((current) => current + 1),
  };
}
