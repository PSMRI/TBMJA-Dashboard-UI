"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { clsx } from "clsx";
import type { Session } from "@/types/session";
import { canAccess, type Screen } from "@/lib/access/access";

const TABS: readonly { href: string; screen: Screen; name: string; purpose: string }[] = [
  { href: "/overview", screen: "overview", name: "Overview", purpose: "Where we stand" },
  { href: "/villages", screen: "villages", name: "Villages", purpose: "Camps and coverage" },
  { href: "/screening", screen: "screening", name: "Screening", purpose: "Who was screened, who was not" },
  { href: "/needs-action", screen: "needs-action", name: "Needs action", purpose: "Who to follow up today" },
  { href: "/cascade", screen: "cascade", name: "Cascade analysis", purpose: "Benchmarks & breakdowns" },
  { href: "/fcsds", screen: "fcsds", name: "FCSDS report", purpose: "Monthly reporting tool" },
  { href: "/beneficiaries", screen: "beneficiaries", name: "Beneficiaries", purpose: "Search & full profile" },
  { href: "/teams-data", screen: "teams-data", name: "Teams & data", purpose: "Freshness & user admin" },
];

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

  return (
    <header className="bg-gradient-to-r from-[#0d2a45] via-primary-deep to-[#1d5688] text-white shadow-[0_2px_10px_rgba(10,30,60,.25)]">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 pt-4 md:px-6">
        <div className="flex items-center gap-3">
          <div
            className="grid h-9 w-9 place-items-center rounded-lg bg-white/10 text-[12px] font-bold tracking-tight"
            aria-hidden="true"
          >
            TB
          </div>
          <div>
            <div className="text-[15px] font-semibold leading-tight">TBMJA Admin Dashboard</div>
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
              {teamsNotSynced} of {totalTeams} block teams not synced in 24 h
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
        className="mx-auto mt-3 flex max-w-7xl gap-1 overflow-x-auto px-4 md:px-6"
        role="tablist"
        aria-label="Dashboard views"
      >
        {TABS.filter((tab) => canAccess(session, tab.screen)).map((tab) => {
          // A static export serves pages with a trailing slash (/overview/); the tab list has none.
          const active = pathname.replace(/\/+$/, "") === tab.href;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              role="tab"
              aria-selected={active}
              className={clsx(
                "shrink-0 rounded-t-lg px-4 pb-2.5 pt-2 text-left transition-colors",
                active ? "bg-base text-ink" : "text-white/80 hover:bg-white/10 hover:text-white"
              )}
            >
              <div className="flex items-center gap-1.5 text-[13px] font-semibold">
                {tab.name}
                {tab.href === "/needs-action" && needsActionBadge > 0 && (
                  <span className="rounded-full bg-bad px-1.5 text-[10px] font-bold text-white">
                    {needsActionBadge}
                  </span>
                )}
              </div>
              <div className={clsx("text-[11px]", active ? "text-ink-3" : "text-white/55")}>
                {tab.purpose}
              </div>
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
