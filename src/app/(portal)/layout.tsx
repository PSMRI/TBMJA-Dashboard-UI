"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAppDispatch, useAppSelector } from "@/lib/hooks/redux";
import { applyScope } from "@/store/slices/filtersSlice";
import { AppHeader } from "@/components/layout/AppHeader";
import { AppSidebar } from "@/components/layout/AppSidebar";
import { ProgrammeFilters } from "@/features/geography/ProgrammeFilters";
import { DATA_REFRESHED_AT, TEAMS_NOT_SYNCED_24H, TOTAL_BLOCK_TEAMS } from "@/store/mockData";
import { APPLY_SESSION_SCOPE, USE_API_AUTH, USE_API_DASHBOARD } from "@/lib/programme/config";
import { AccessDenied } from "@/components/layout/AccessDenied";
import { canAccess, screenForPath } from "@/lib/access/access";
import { signOutFromService } from "@/store/slices/authSlice";
import { useProgrammeNeedsAction } from "@/features/needs-action/useProgrammeNeedsAction";
import { needsActionBadge } from "@/features/needs-action/needsActionModel";

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const dispatch = useAppDispatch();
  const session = useAppSelector((state) => state.auth.session);
  const restored = useAppSelector((state) => state.auth.restored);
  // The tab badge needs the queue totals on every page, not just this tab.
  const { data: needsAction, refreshedAt } = useProgrammeNeedsAction();

  useEffect(() => {
    if (!session && restored) {
      router.replace("/login");
    }
  }, [session, restored, router]);

  // Sample scopes name sample geography, so they are applied only where the filters are sample too.
  useEffect(() => {
    if (session && APPLY_SESSION_SCOPE) dispatch(applyScope(session.scope));
  }, [dispatch, session]);

  if (!session) {
    return restored ? null : <div role="status" className="grid min-h-screen place-items-center text-sm text-ink-3">Restoring your session…</div>;
  }

  const screen = screenForPath(pathname);
  const allowed = !screen || canAccess(session, screen);
  const badge = needsAction ? needsActionBadge(needsAction.queues) : 0;

  return (
    <div className="flex min-h-screen flex-1 flex-col bg-base">
      <AppHeader
        session={session}
        dataRefreshedAt={USE_API_DASHBOARD ? refreshedAt ?? "—" : DATA_REFRESHED_AT}
        teamsNotSynced={USE_API_DASHBOARD ? null : TEAMS_NOT_SYNCED_24H}
        totalTeams={USE_API_DASHBOARD ? null : TOTAL_BLOCK_TEAMS}
        needsActionBadge={badge}
        onSignOut={USE_API_AUTH ? () => dispatch(signOutFromService()) : undefined}
      />
      <div className="flex min-w-0 flex-1 flex-col lg:flex-row">
        <AppSidebar session={session} />
        <div className="min-w-0 flex-1">
          <ProgrammeFilters />
          <main className="mx-auto w-full max-w-7xl px-4 py-5 md:px-6">{allowed ? children : <AccessDenied />}</main>
        </div>
      </div>
    </div>
  );
}
