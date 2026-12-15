"use client";

import { clsx } from "clsx";
import { Fragment, type ReactNode } from "react";
import { Select, type SelectOption } from "@/components/ui/Select";
import type { Period } from "@/types/filters";

export interface FilterControl {
  field: string;
  label: string;
  value: string;
  all: string;
  options: SelectOption[];
  locked: boolean;
  visible: boolean;
  selectedName?: string;
}
export interface FilterBarProps {
  controls: FilterControl[];
  period: Period;
  /** Quick period buttons to offer, in order. */
  periods: Period[];
  /** Optional "filter by" date-basis dropdown; absent on screens that do not use it. */
  dateBasis?: { value: string; options: SelectOption[]; onChange: (value: string) => void };
  campStatus: string;
  campStatuses: SelectOption[];
  allCampStatuses: string;
  /** `fixed`: the pickers are always shown, so there is no "Custom" button. */
  range: { visible: boolean; from: string; to: string; fixed?: boolean };
  breadcrumb: string[];
  loading: boolean;
  error: string | null;
  onChange: (field: string, value: string) => void;
  onPeriodChange: (period: Period) => void;
  onCampStatusChange: (status: string) => void;
  onRangeChange: (range: { from: string; to: string }) => void;
  onToggleRange: () => void;
  onReset: () => void;
}

/** Shared look of the bar's dropdowns and date boxes. */
const CONTROL = "rounded-lg border border-line bg-white px-3 py-1.5 text-[12px] text-ink-2";

/** Small line icon in the text colour; decorative only. */
const Icon = ({ children }: { children: ReactNode }) => (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">{children}</svg>
);

/** Filter-bar presentation; data and actions are supplied by its hook. */
export function FilterBar(props: FilterBarProps) {
  // With a date basis and fixed pickers the dates sit in the basis group; otherwise they open in their own row.
  const grouped = Boolean(props.dateBasis && props.range.fixed);
  const visible = props.controls.filter((control) => control.visible);
  const location = visible.filter((control) => control.field !== "team");
  // One signal for the dot and Reset: something is narrowing the data.
  const filtered = props.controls.some((control) => control.value !== control.all) || props.campStatus !== props.allCampStatuses;
  const select = (control: FilterControl) => <Select key={control.field} label={control.label} value={control.value}
    placeholder={{ id: control.all, name: control.all }} options={control.options} locked={control.locked} disabled={props.loading || Boolean(props.error)}
    selectedName={control.selectedName} onChange={(value) => props.onChange(control.field, value)} />;
  const dateRange = (
    <>
      <label className="text-ink-3">From<input type="date" value={props.range.from} onChange={(event) => props.onRangeChange({ from: event.target.value, to: props.range.to })} className={clsx(CONTROL, "ml-1.5")} /></label>
      <label className="text-ink-3">To<input type="date" value={props.range.to} onChange={(event) => props.onRangeChange({ from: props.range.from, to: event.target.value })} className={clsx(CONTROL, "ml-1.5")} /></label>
    </>
  );
  return (
    <div className="border-b border-line bg-panel" aria-busy={props.loading || undefined} title={props.error ?? undefined}>
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 px-4 py-2.5 md:px-6">
        {filtered && <span className="mr-1 h-2 w-2 rounded-full bg-ink" aria-hidden="true" />}
        <div className="flex items-center gap-1 rounded-lg bg-base p-1">
          {props.periods.map((period) => <button key={period} onClick={() => props.onPeriodChange(period)} className={clsx("rounded px-2.5 py-1 text-[12px] font-medium transition-colors", props.period === period ? "bg-primary text-white" : "text-ink-2 hover:bg-white")}>{period}</button>)}
          {!props.range.fixed && <button onClick={props.onToggleRange} className={clsx("rounded px-2.5 py-1 text-[12px] font-medium transition-colors", props.period === "Custom" ? "bg-primary text-white" : "text-ink-2 hover:bg-white")}>Custom</button>}
        </div>
        {props.dateBasis && <div className="flex items-center gap-2 rounded-lg border border-line bg-base p-1.5 text-[12px]">
          <select value={props.dateBasis.value} onChange={(event) => props.dateBasis?.onChange(event.target.value)} aria-label="Filter by date" title="Filter by date" className={CONTROL}>
            {props.dateBasis.options.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}
          </select>
          {grouped && dateRange}
        </div>}
        {props.dateBasis && <span className="mx-1 h-6 w-px bg-line" aria-hidden="true" />}
        {visible.filter((control) => control.field === "team").map(select)}
        <select value={props.campStatus} onChange={(event) => props.onCampStatusChange(event.target.value)} aria-label="Camp status" title="Camp status" className={CONTROL}>
          <option value={props.allCampStatuses}>{props.allCampStatuses}</option>
          {props.campStatuses.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}
        </select>
        <button onClick={props.onReset} className={clsx("ml-auto inline-flex items-center gap-1 text-[11.5px] font-medium hover:underline", filtered ? "text-primary" : "text-ink-3")}><Icon><path d="M1 4v6h6" /><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" /></Icon>Reset filters</button>
      </div>
      {location.length > 0 && <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 px-4 pb-2.5 md:px-6">
        <span className="mr-1 text-[10.5px] font-semibold uppercase tracking-wide text-ink-3">Location</span>
        {location.map((control, index) => <Fragment key={control.field}>{index > 0 && <span className="text-ink-3" aria-hidden="true">›</span>}{select(control)}</Fragment>)}
      </div>}
      {props.range.visible && !grouped && <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 pb-2 text-[12px] md:px-6">{dateRange}</div>}
      <div className="border-t border-line-soft bg-base/60">
      <div className="mx-auto flex max-w-7xl items-center gap-1.5 px-4 py-1.5 text-xs md:px-6">
        <Icon><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" /></Icon>
        <p className="text-[11px] text-ink-3">
          {props.breadcrumb.map((part, index) => <span key={`${index}-${part}`}>
            {index > 0 && " › "}
            <span className={index === props.breadcrumb.length - 1 ? "font-semibold text-ink" : ""}>{part}</span>
          </span>)}
        </p>
        {props.controls.some((control) => control.locked) && <span className="ml-2 text-[11px] text-ink-3">· locked filters are set by your role</span>}
      </div>
      </div>
      {(props.loading || props.error) && <span className="sr-only" role={props.error ? "alert" : "status"}>{props.error ?? "Loading geography filters…"}</span>}
    </div>
  );
}
