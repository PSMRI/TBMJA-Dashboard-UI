"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAppDispatch, useAppSelector } from "@/lib/hooks/redux";
import { loadNeedsAction } from "@/store/slices/needsActionSlice";
import { applyScope } from "@/store/slices/filtersSlice";
import { AppHeader } from "@/components/layout/AppHeader";
import { ProgrammeFilters } from "@/features/geography/ProgrammeFilters";
import { DATA_REFRESHED_AT, TEAMS_NOT_SYNCED_24H, TOTAL_BLOCK_TEAMS } from "@/store/mockData";
import { USE_API_FILTERS } from "@/lib/programme/config";

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const session = useAppSelector((state) => state.auth.session);
  const filters = useAppSelector((state) => state.filters);
  const needsAction = useAppSelector((state) => state.needsAction.data);

  useEffect(() => {
    if (!session) {
      router.replace("/login");
    }
  }, [session, router]);

  // Sample role mappings belong only to demo geography, never Java location IDs.
  useEffect(() => {
    if (session && !USE_API_FILTERS) dispatch(applyScope(session.scope));
  }, [dispatch, session]);

  // The tab badge needs the queue totals on every page, not just this tab.
  useEffect(() => {
    if (session) dispatch(loadNeedsAction({ filters, scope: session.scope }));
  }, [dispatch, filters, session]);

  if (!session) return null;

  const needsActionBadge = needsAction?.queues.reduce((sum, q) => sum + q.count, 0) ?? 0;

  return (
    <div className="flex min-h-screen flex-1 flex-col bg-base">
      <AppHeader
        session={session}
        dataRefreshedAt={DATA_REFRESHED_AT}
        teamsNotSynced={TEAMS_NOT_SYNCED_24H}
        totalTeams={TOTAL_BLOCK_TEAMS}
        needsActionBadge={needsActionBadge}
      />
      <ProgrammeFilters />
      <main className="mx-auto w-full max-w-7xl px-4 py-5 md:px-6">{children}</main>
    </div>
  );
}
