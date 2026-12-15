import { clsx } from "clsx";

export interface SelectOption { id: string; name: string }

/** Presentation only: options may come from any API, local data or parent. */
export function Select({ label, value, options, placeholder, locked, disabled, selectedName, onChange }: {
  label: string;
  value: string;
  options: SelectOption[];
  placeholder?: SelectOption;
  locked?: boolean;
  disabled?: boolean;
  selectedName?: string;
  onChange: (value: string) => void;
}) {
  return (
    <span className="relative inline-flex items-center">
      {locked && <span className="pointer-events-none absolute left-2 text-[10px] text-ink-3">🔒</span>}
      <select value={value} onChange={(event) => onChange(event.target.value)} disabled={locked || disabled}
        aria-label={locked ? `${label} — set by your role` : label} title={locked ? "Set by your role" : label}
        className={clsx("max-w-[150px] rounded-lg border py-1.5 pr-3 text-[12px]", value && value !== placeholder?.id ? "border-ink-3/60 bg-base text-ink" : "border-line bg-white text-ink-2", locked ? "cursor-not-allowed pl-6 opacity-70" : "pl-3")}>
        {placeholder && <option value={placeholder.id}>{placeholder.name}</option>}
        {value && value !== placeholder?.id && !options.some((option) => option.id === value) && <option value={value}>{selectedName ?? value}</option>}
        {options.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}
      </select>
    </span>
  );
}
