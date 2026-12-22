"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAppDispatch, useAppSelector } from "@/lib/hooks/redux";
import { applyScope } from "@/store/slices/filtersSlice";
import { AppHeader } from "@/components/layout/AppHeader";
import { AppSidebar } from "@/components/layout/AppSidebar";
import { ProgrammeFilters } from "@/features/geography/ProgrammeFilters";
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

  // The signed-in user's scope pins the filters.
  useEffect(() => {
    if (session) dispatch(applyScope(session.scope));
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
        dataRefreshedAt={refreshedAt ?? "—"}
        needsActionBadge={badge}
        onSignOut={() => dispatch(signOutFromService())}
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
