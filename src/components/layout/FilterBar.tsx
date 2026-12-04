"use client";

import { useMemo, useState } from "react";
import { clsx } from "clsx";
import { useAppDispatch, useAppSelector } from "@/lib/hooks/redux";
import {
  setPeriod, setCustomRange, setCampStatus,
  setState, setDistrict, setBlock, setPhi, setVillage, setTeam, resetFilters,
} from "@/store/slices/filtersSlice";
import { geographyOptions } from "@/lib/data/select";
import { CAMP_STATUSES } from "@/lib/data/villages";
import {
  ALL_BLOCKS, ALL_CAMP_STATUS, ALL_DISTRICTS, ALL_PHIS, ALL_STATES, ALL_TEAMS, ALL_VILLAGES,
  type Period,
} from "@/types/filters";

const PERIODS: Period[] = ["Last 7 days", "This month", "This cycle", "Since launch"];

export function FilterBar() {
  const dispatch = useAppDispatch();
  const filters = useAppSelector((s) => s.filters);
  const session = useAppSelector((s) => s.auth.session);
  const [showRange, setShowRange] = useState(false);

  const scope = session?.scope ?? { level: "national" as const };
  const options = useMemo(() => geographyOptions(scope, filters), [scope, filters]);

  // DB-02: a level fixed by the role is shown locked, not hidden, so people can
  // see what they are scoped to rather than wonder what is missing.
  const locked = {
    state: Boolean(scope.state),
    district: Boolean(scope.district),
    block: Boolean(scope.block),
    phi: Boolean(scope.phi),
    village: Boolean(scope.village),
    team: Boolean(scope.team),
  };

  const anyLocked = Object.values(locked).some(Boolean);

  // DB-01: the levels are nested, so each dropdown only appears once the one
  // above it has been resolved — either the user picked a value, or their role
  // fixes it. A National Admin therefore starts with State alone, and District
  // appears only after a state is chosen; a State Admin sees State locked to
  // their own state with District already available beneath it.
  const resolved = {
    state: locked.state || filters.state !== ALL_STATES,
    district: locked.district || filters.district !== ALL_DISTRICTS,
    block: locked.block || filters.block !== ALL_BLOCKS,
    phi: locked.phi || filters.phi !== ALL_PHIS,
  };

  const show = {
    state: true,
    district: resolved.state,
    block: resolved.district,
    phi: resolved.block,
    village: resolved.phi,
    team: resolved.block,
  };

  return (
    <div className="border-b border-line bg-panel">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 px-4 py-2.5 md:px-6">
        <div className="flex items-center gap-1 rounded-md bg-base p-1">
          {PERIODS.map((p) => (
            <button
              key={p}
              onClick={() => { dispatch(setPeriod(p)); setShowRange(false); }}
              className={clsx(
                "rounded px-2.5 py-1 text-[12px] font-medium transition-colors",
                filters.period === p ? "bg-primary text-white" : "text-ink-2 hover:bg-white"
              )}
            >
              {p}
            </button>
          ))}
          <button
            onClick={() => setShowRange((v) => !v)}
            className={clsx(
              "rounded px-2.5 py-1 text-[12px] font-medium transition-colors",
              filters.period === "Custom" ? "bg-primary text-white" : "text-ink-2 hover:bg-white"
            )}
          >
            Custom
          </button>
        </div>

        <Select label="State" value={filters.state} allLabel={ALL_STATES}
          options={options.states} locked={locked.state}
          onChange={(v) => dispatch(setState(v))} />
        {show.district && (
          <Select label="District" value={filters.district} allLabel={ALL_DISTRICTS}
            options={options.districts} locked={locked.district}
            onChange={(v) => dispatch(setDistrict(v))} />
        )}
        {show.block && (
          <Select label="TB unit" value={filters.block} allLabel={ALL_BLOCKS}
            options={options.blocks} locked={locked.block}
            onChange={(v) => dispatch(setBlock(v))} />
        )}
        {show.phi && (
          <Select label="PHI" value={filters.phi} allLabel={ALL_PHIS}
            options={options.phis} locked={locked.phi}
            onChange={(v) => dispatch(setPhi(v))} />
        )}
        {show.village && (
          <Select label="Village" value={filters.village} allLabel={ALL_VILLAGES}
            options={options.villages} locked={locked.village}
            onChange={(v) => dispatch(setVillage(v))} />
        )}
        {show.team && (
          <Select label="Camp team" value={filters.team} allLabel={ALL_TEAMS}
            options={options.teams} locked={locked.team}
            onChange={(v) => dispatch(setTeam(v))} />
        )}

        {/* DB-03: camp-status filter */}
        <select
          value={filters.campStatus}
          onChange={(e) => dispatch(setCampStatus(e.target.value))}
          aria-label="Camp status"
          title="Camp status"
          className="rounded-md border border-line bg-white px-2 py-1 text-[12px] text-ink-2"
        >
          <option value={ALL_CAMP_STATUS}>{ALL_CAMP_STATUS}</option>
          {CAMP_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>

        <button
          onClick={() => dispatch(resetFilters())}
          className="ml-auto text-[11.5px] font-medium text-primary hover:underline"
        >
          Reset filters
        </button>
      </div>

      {showRange && (
        <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 pb-2 text-[12px] md:px-6">
          <label className="text-ink-3">From
            <input type="date" defaultValue={filters.from ?? "2026-10-01"}
              onChange={(e) => dispatch(setCustomRange({ from: e.target.value, to: filters.to ?? "2026-11-25" }))}
              className="ml-1.5 rounded-md border border-line px-2 py-1 text-ink-2" />
          </label>
          <label className="text-ink-3">To
            <input type="date" defaultValue={filters.to ?? "2026-11-25"}
              onChange={(e) => dispatch(setCustomRange({ from: filters.from ?? "2026-10-01", to: e.target.value }))}
              className="ml-1.5 rounded-md border border-line px-2 py-1 text-ink-2" />
          </label>
        </div>
      )}

      <div className="mx-auto flex max-w-7xl items-center gap-1 px-4 pb-2 text-xs md:px-6">
        <Breadcrumb filters={filters} options={options} />
        {anyLocked && <span className="ml-2 text-[11px] text-ink-3">· locked filters are set by your role</span>}
      </div>
    </div>
  );
}

/** DB-04: the drill path, with each level shown in order. */
function Breadcrumb({
  filters,
  options,
}: {
  filters: ReturnType<typeof useAppSelector<"filters">> extends never ? never : import("@/types/filters").Filters;
  options: ReturnType<typeof geographyOptions>;
}) {
  const nameOf = (list: { id: string; name: string }[], id: string) =>
    list.find((o) => o.id === id)?.name ?? id;

  const parts: string[] = ["All states"];
  if (filters.state !== ALL_STATES) parts[0] = nameOf(options.states, filters.state);
  if (filters.district !== ALL_DISTRICTS) parts.push(nameOf(options.districts, filters.district));
  if (filters.block !== ALL_BLOCKS) parts.push(nameOf(options.blocks, filters.block));
  if (filters.phi !== ALL_PHIS) parts.push(nameOf(options.phis, filters.phi));
  if (filters.village !== ALL_VILLAGES) parts.push(nameOf(options.villages, filters.village));

  return (
    <p className="text-[11px] text-ink-3">
      {parts.map((part, i) => (
        <span key={part}>
          {i > 0 && " › "}
          <span className={i === parts.length - 1 ? "font-semibold text-ink" : ""}>{part}</span>
        </span>
      ))}
    </p>
  );
}

function Select({
  label, value, allLabel, options, locked, onChange,
}: {
  /** Accessible name — without it a screen reader announces a bare combobox. */
  label: string;
  value: string;
  allLabel: string;
  options: { id: string; name: string }[];
  locked?: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <span className="relative inline-flex items-center">
      {locked && <span className="pointer-events-none absolute left-2 text-[10px] text-ink-3">🔒</span>}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={locked}
        aria-label={locked ? `${label} — set by your role` : label}
        title={locked ? "Set by your role" : label}
        className={clsx(
          "max-w-[150px] rounded-md border border-line bg-white py-1 pr-2 text-[12px] text-ink-2",
          locked ? "cursor-not-allowed pl-6 opacity-70" : "pl-2"
        )}
      >
        <option value={allLabel}>{allLabel}</option>
        {options.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
      </select>
    </span>
  );
}
