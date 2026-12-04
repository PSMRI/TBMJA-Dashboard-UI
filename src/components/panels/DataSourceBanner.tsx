"use client";

import { clsx } from "clsx";
import { API_BASE, LIVE_ENABLED } from "@/lib/api/live";
import type { LiveStatus } from "@/types/live";

/**
 * Says plainly which numbers are on screen. A dashboard that silently falls
 * back to sample data is worse than one that fails, because the figures still
 * look authoritative.
 */
export function DataSourceBanner({ live }: { live: LiveStatus }) {
  if (live.state === "live") {
    return (
      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-ok/30 bg-ok-bg px-3 py-2 text-[12px] text-ok">
        <span className="h-2 w-2 rounded-full bg-ok" />
        <b>Live data</b>
        <span className="text-ok/80">
          Outcome figures from {API_BASE.replace(/^https?:\/\//, "")} · fetched {live.fetchedAt}
        </span>
      </div>
    );
  }

  return (
    <div className={clsx(
      "flex flex-wrap items-start gap-2 rounded-lg border px-3 py-2 text-[12px]",
      LIVE_ENABLED ? "border-warn/30 bg-warn-bg text-[#9a6210]" : "border-line bg-base text-ink-2"
    )}>
      <span className={clsx("mt-1 h-2 w-2 shrink-0 rounded-full", LIVE_ENABLED ? "bg-warn" : "bg-wait")} />
      <span className="min-w-0">
        <b>Sample data</b> — {live.reason}.
        {live.detail && <span className="block text-[11px] opacity-90">{live.detail}</span>}
        {!LIVE_ENABLED && (
          <span className="block text-[11px] opacity-90">
            Set NEXT_PUBLIC_API_BASE_URL to point the dashboard at the programme API.
          </span>
        )}
      </span>
    </div>
  );
}
