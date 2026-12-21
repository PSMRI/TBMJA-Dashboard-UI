"use client";

import { useState } from "react";
import { useProgrammeQuery } from "@/lib/hooks/useProgrammeQuery";
import { useGetAdminUsersQuery } from "@/lib/api/endpoints/adminApi";
import { combineQueries } from "@/lib/hooks/programmeSource";

/** The Users panel: reads `/api/admin?tab=emp`, which is not filtered by geography because that API does not take it. */
export function useProgrammeUsers() {
  const query = useProgrammeQuery();
  const [page, setPage] = useState(0);
  const list = useGetAdminUsersQuery({ params: {}, sessionKey: query.context.sessionKey, page }, { skip: query.skip });
  const { error } = combineQueries(query, [list]);
  const data = list.currentData ?? list.data;
  const hasMore = !!data && data.pages !== null && page + 1 < data.pages;
  return {
    users: data?.rows ?? [],
    total: data?.total ?? data?.rows.length ?? 0,
    loading: !data && !error,
    error,
    hasMore, loadingMore: list.isFetching && page > 0,
    loadMore: () => setPage((current) => current + 1),
  };
}
