import { clsx } from "clsx";
import { formatIndianNumber } from "@/lib/utils/format";
import type { GeographyLevel } from "@/types/filters";

export interface GeographyPanelProps {
  reach: { level: GeographyLevel; label: string; total: number | null; active: number | null; inactive: number | null }[];
  dataAsOf: string;
  staleTeams: number | null;
  loading?: boolean;
  error?: string | null;
  onVillagesClick?: () => void;
}

/** The original compact programme-reach strip, with data supplied by its caller. */
export function GeographyPanel(props: GeographyPanelProps) {
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-xl border border-line bg-panel px-4 py-2.5 text-[12.5px] shadow-[var(--shadow)]"
      aria-busy={props.loading || undefined} title={props.error ?? undefined}>
      <span className="font-semibold text-ink">Programme reach</span>
      {props.reach.map((row) => (
        <span key={row.level} onClick={row.level === "village" ? props.onVillagesClick : undefined}
          className={clsx("flex items-baseline gap-1.5 text-ink-3", row.level === "village" && props.onVillagesClick && "cursor-pointer hover:text-primary")}>
          {row.label}
          <b className="text-[14px] text-ink tnum">{row.total === null ? "—" : formatIndianNumber(row.total)}</b>
          <span className="text-[11px] text-ok tnum">{row.active ?? "—"} active</span>
          {row.inactive !== null && row.inactive > 0 && <span className="text-[11px] text-ink-3 tnum">{row.inactive} inactive</span>}
        </span>
      ))}
      <span className="ml-auto text-[11.5px] text-ink-3">
        Data as of {props.dataAsOf}
        {props.staleTeams !== null && props.staleTeams > 0 && ` · ${props.staleTeams} team(s) not synced`}
      </span>
      {props.error && <span className="sr-only" role="alert">{props.error}</span>}
    </div>
  );
}
