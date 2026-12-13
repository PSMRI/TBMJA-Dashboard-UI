"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAppDispatch, useAppSelector } from "@/lib/hooks/redux";
import { applyScope } from "@/store/slices/filtersSlice";
import { AppHeader } from "@/components/layout/AppHeader";
import { ProgrammeFilters } from "@/features/geography/ProgrammeFilters";
import { DATA_REFRESHED_AT, TEAMS_NOT_SYNCED_24H, TOTAL_BLOCK_TEAMS } from "@/store/mockData";
import { USE_API_AUTH, USE_API_DASHBOARD, USE_API_FILTERS } from "@/lib/programme/config";
import { signOut } from "@/store/slices/authSlice";
import { useProgrammeNeedsAction } from "@/features/needs-action/useProgrammeNeedsAction";
import { needsActionBadge } from "@/features/needs-action/needsActionModel";

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const session = useAppSelector((state) => state.auth.session);
  // The tab badge needs the queue totals on every page, not just this tab.
  const { data: needsAction, refreshedAt } = useProgrammeNeedsAction();

  useEffect(() => {
    if (!session) {
      router.replace("/login");
    }
  }, [session, router]);

  // Sample role mappings belong only to demo geography, never Java location IDs.
  useEffect(() => {
    if (session && !USE_API_FILTERS) dispatch(applyScope(session.scope));
  }, [dispatch, session]);

  if (!session) return null;

  const badge = needsAction ? needsActionBadge(needsAction.queues) : 0;

  return (
    <div className="flex min-h-screen flex-1 flex-col bg-base">
      <AppHeader
        session={session}
        dataRefreshedAt={USE_API_DASHBOARD ? refreshedAt ?? "—" : DATA_REFRESHED_AT}
        teamsNotSynced={USE_API_DASHBOARD ? null : TEAMS_NOT_SYNCED_24H}
        totalTeams={USE_API_DASHBOARD ? null : TOTAL_BLOCK_TEAMS}
        needsActionBadge={badge}
        onSignOut={USE_API_AUTH ? () => dispatch(signOut()) : undefined}
      />
      <ProgrammeFilters />
      <main className="mx-auto w-full max-w-7xl px-4 py-5 md:px-6">{children}</main>
    </div>
  );
}
