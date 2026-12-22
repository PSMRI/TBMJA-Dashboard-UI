"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { clsx } from "clsx";
import type { Session } from "@/types/session";
import { canAccess } from "@/lib/access/access";
import { NAV, isActive } from "./navigation";

export function AppHeader({
  session,
  dataRefreshedAt,
  teamsNotSynced,
  totalTeams,
  needsActionBadge,
  onSignOut,
}: {
  session: Session;
  dataRefreshedAt: string;
  /** Null when no source reports it (live data), so the line is left out rather than shown with a made-up figure. */
  teamsNotSynced: number | null;
  totalTeams: number | null;
  needsActionBadge: number;
  /** Given only when sign-in is real; the demo has nothing to sign out of. */
  onSignOut?: () => void;
}) {
  const pathname = usePathname();
  // The header lists the dashboard pages; the other modules are in the side menu.
  const tabs = NAV.filter((item) => item.group === "Pages" && item.href !== undefined && canAccess(session, item.screen));

  return (
    <header className="bg-gradient-to-r from-[#0d2a45] via-primary-deep to-[#1d5688] text-white shadow-[0_2px_10px_rgba(10,30,60,.25)]">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 pt-4 md:px-6">
        <div className="flex items-center gap-3">
          <div
            className="grid h-9 w-9 place-items-center rounded-lg bg-white/10 text-[12px] font-bold tracking-tight"
            aria-hidden="true"
          >
            TB
          </div>
          <div>
            <div className="text-[15px] font-semibold leading-tight">Intelligent TB Portal</div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-white/65">
              TB Mukt Janjati Abhiyan · TB elimination cascade
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-white/70">
          <span>Data refreshed {dataRefreshedAt}</span>
          {teamsNotSynced !== null && totalTeams !== null && (
            <button className="inline-flex items-center gap-1.5 hover:text-white">
              <span className="h-2 w-2 rounded-full bg-[#f2b84b]" aria-hidden="true" />
              {teamsNotSynced} of {totalTeams} block teams not synced
            </button>
          )}
          <span className="rounded-full bg-white/15 px-2.5 py-0.5 font-medium text-white">
            {session.scopeLabel}
          </span>
          {onSignOut && (
            <button type="button" onClick={onSignOut} className="rounded-full border border-white/30 px-2.5 py-0.5 font-medium text-white hover:bg-white/10">
              Sign out
            </button>
          )}
        </div>
      </div>

      <nav
        className="mt-3 flex gap-1 overflow-x-auto px-4 [scrollbar-width:none] md:px-6 [&::-webkit-scrollbar]:hidden"
        aria-label="Dashboard views"
      >
        {tabs.map((tab) => {
          const active = isActive(tab, pathname);
          return (
            <Link
              key={tab.screen}
              href={tab.href!}
              aria-current={active ? "page" : undefined}
              className={clsx("shrink-0 rounded-t-lg px-4 pb-2.5 pt-2 text-left transition-colors", active ? "bg-base text-ink" : "text-white/80 hover:bg-white/10 hover:text-white")}
            >
              <div className="flex items-center gap-1.5 text-[13px] font-semibold">
                {tab.name}
                {tab.href === "/needs-action" && needsActionBadge > 0 && (
                  <span className="rounded-full bg-bad px-1.5 text-[10px] font-bold text-white">{needsActionBadge}</span>
                )}
              </div>
              <div className={clsx("text-[11px]", active ? "text-ink-3" : "text-white/55")}>{tab.purpose}</div>
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
