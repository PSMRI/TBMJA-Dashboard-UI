"use client";

import { API_BASE_URL } from "@/lib/api/config";
import type { LiveStatus } from "@/types/live";

/** Says plainly which numbers are on screen: they come from the programme API, fetched at the time shown. */
export function DataSourceBanner({ live }: { live: LiveStatus }) {
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-ok/30 bg-ok-bg px-3 py-2 text-[12px] text-ok">
      <span className="h-2 w-2 rounded-full bg-ok" />
      <b>Live data</b>
      <span className="text-ok/80">
        Outcome figures from {API_BASE_URL.replace(/^https?:\/\//, "")} · fetched {live.fetchedAt}
      </span>
    </div>
  );
}
