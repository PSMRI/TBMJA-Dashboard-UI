"use client";

import { clsx } from "clsx";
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
  campStatus: string;
  campStatuses: SelectOption[];
  allCampStatuses: string;
  range: { visible: boolean; from: string; to: string };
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

/** Original filter-bar presentation; data and actions are supplied by its hook. */
export function FilterBar(props: FilterBarProps) {
  const periods: Period[] = ["Last 7 days", "This month", "This cycle", "Since launch"];
  return (
    <div className="border-b border-line bg-panel" aria-busy={props.loading || undefined} title={props.error ?? undefined}>
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 px-4 py-2.5 md:px-6">
        <div className="flex items-center gap-1 rounded-md bg-base p-1">
          {periods.map((period) => <button key={period} onClick={() => props.onPeriodChange(period)} className={clsx("rounded px-2.5 py-1 text-[12px] font-medium transition-colors", props.period === period ? "bg-primary text-white" : "text-ink-2 hover:bg-white")}>{period}</button>)}
          <button onClick={props.onToggleRange} className={clsx("rounded px-2.5 py-1 text-[12px] font-medium transition-colors", props.period === "Custom" ? "bg-primary text-white" : "text-ink-2 hover:bg-white")}>Custom</button>
        </div>
        {props.controls.filter((control) => control.visible).map((control) => <Select key={control.field} label={control.label} value={control.value}
          placeholder={{ id: control.all, name: control.all }} options={control.options} locked={control.locked} disabled={props.loading || Boolean(props.error)}
          selectedName={control.selectedName} onChange={(value) => props.onChange(control.field, value)} />)}
        <select value={props.campStatus} onChange={(event) => props.onCampStatusChange(event.target.value)} aria-label="Camp status" title="Camp status"
          className="rounded-md border border-line bg-white px-2 py-1 text-[12px] text-ink-2">
          <option value={props.allCampStatuses}>{props.allCampStatuses}</option>
          {props.campStatuses.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}
        </select>
        <button onClick={props.onReset} className="ml-auto text-[11.5px] font-medium text-primary hover:underline">Reset filters</button>
      </div>
      {props.range.visible && <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 pb-2 text-[12px] md:px-6">
        <label className="text-ink-3">From<input type="date" value={props.range.from} onChange={(event) => props.onRangeChange({ from: event.target.value, to: props.range.to })} className="ml-1.5 rounded-md border border-line px-2 py-1 text-ink-2" /></label>
        <label className="text-ink-3">To<input type="date" value={props.range.to} onChange={(event) => props.onRangeChange({ from: props.range.from, to: event.target.value })} className="ml-1.5 rounded-md border border-line px-2 py-1 text-ink-2" /></label>
      </div>}
      <div className="mx-auto flex max-w-7xl items-center gap-1 px-4 pb-2 text-xs md:px-6">
        <p className="text-[11px] text-ink-3">
          {props.breadcrumb.map((part, index) => <span key={`${index}-${part}`}>
            {index > 0 && " › "}
            <span className={index === props.breadcrumb.length - 1 ? "font-semibold text-ink" : ""}>{part}</span>
          </span>)}
        </p>
        {props.controls.some((control) => control.locked) && <span className="ml-2 text-[11px] text-ink-3">· locked filters are set by your role</span>}
      </div>
      {(props.loading || props.error) && <span className="sr-only" role={props.error ? "alert" : "status"}>{props.error ?? "Loading geography filters…"}</span>}
    </div>
  );
}
