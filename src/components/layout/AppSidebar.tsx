"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { clsx } from "clsx";
import type { Session } from "@/types/session";
import { canAccess, type Screen } from "@/lib/access/access";
import { NAV, isActive } from "./navigation";

/** Pages opened from the side menu, listed above the other modules. */
const TOOLS = "Assistant";
const SECTION = "Operations & admin";
const ITEM = "flex shrink-0 items-start gap-3 rounded-lg px-3 py-2 text-left transition-colors max-lg:min-w-44";

const icon = (paths: ReactNode) => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="mt-0.5 shrink-0">
    {paths}
  </svg>
);
const ICONS: Partial<Record<Screen, ReactNode>> = {
  fleet: icon(<><rect x="4" y="5" width="16" height="11" rx="1.5" /><path d="M2 20h20" /></>),
  inventory: icon(<><rect x="3" y="4" width="18" height="5" rx="1" /><path d="M5 9v10h14V9" /><path d="M10 13h4" /></>),
  "micro-planning": icon(<><path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Z" /><path d="M9 4v14M15 6v14" /></>),
  assistant: icon(<><path d="M4 5h16v11H9l-5 4V5Z" /><path d="M8 9h8M8 12h5" /></>),
  admin: icon(<><path d="M12 3 4 6v6c0 4.5 3.3 7.8 8 9 4.7-1.2 8-4.5 8-9V6l-8-3Z" /><circle cx="12" cy="11" r="2" /></>),
};

/**
 * The other programme modules. Fleet opens its console in a new tab; the rest are placeholders for modules not built
 * yet. The assistant is a page of this app, opened in place. Below `lg` the list lies in a row above the page.
 * Items the session cannot open are left out.
 */
export function AppSidebar({ session }: { session: Session }) {
  const pathname = usePathname();
  const tools = NAV.filter((item) => item.group === TOOLS && item.href !== undefined && canAccess(session, item.screen));
  const items = NAV.filter((item) => item.group === SECTION && canAccess(session, item.screen));
  if (tools.length === 0 && items.length === 0) return null;

  return (
    <aside className="shrink-0 bg-gradient-to-b from-[#0d2a45] via-primary-deep to-[#1d5688] text-white lg:w-48">
      <nav className="flex gap-1 overflow-x-auto px-3 py-3 [scrollbar-width:none] lg:flex-col lg:overflow-visible [&::-webkit-scrollbar]:hidden" aria-label="Operations and admin">
        {tools.map((item) => {
          const active = isActive(item, pathname);
          return (
            <Link key={item.screen} href={item.href!} aria-current={active ? "page" : undefined}
              className={clsx(ITEM, active ? "bg-panel text-ink shadow-[0_2px_8px_rgba(10,30,60,.25)]" : "text-white/80 hover:bg-white/10 hover:text-white")}>
              {ICONS[item.screen]}
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-semibold leading-tight">{item.name}</span>
                <span className={clsx("block text-[10.5px] leading-tight", active ? "text-ink-2" : "text-white/55")}>{item.purpose}</span>
              </span>
            </Link>
          );
        })}
        {items.length > 0 && <div className="hidden px-3 pb-1 pt-1 text-[10.5px] font-semibold uppercase tracking-wide text-white/50 lg:block">{SECTION}</div>}
        {items.map((item) => {
          const label = (
            <>
              {ICONS[item.screen]}
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-2 text-[13px] font-semibold leading-tight">
                  {item.name}
                  {item.external && <span aria-hidden="true">↗</span>}
                  {!item.external && <span className="rounded-full bg-white/15 px-1.5 py-px text-[10px] font-medium text-white/80">Soon</span>}
                </span>
                <span className="block text-[10.5px] leading-tight text-white/55">{item.purpose}</span>
              </span>
            </>
          );
          return item.external ? (
            <a key={item.screen} href={item.external} target="_blank" rel="noopener noreferrer" className={clsx(ITEM, "text-white/80 hover:bg-white/10 hover:text-white")}>{label}</a>
          ) : (
            <span key={item.screen} aria-disabled="true" title="Coming soon" className={clsx(ITEM, "cursor-not-allowed text-white/80 opacity-50")}>{label}</span>
          );
        })}
      </nav>
    </aside>
  );
}
