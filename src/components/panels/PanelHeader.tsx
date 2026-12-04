import type { ReactNode } from "react";
import { SourceChip } from "./SourceChip";

export function PanelHeader({ title, helper }: { title: string; helper?: string }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-line-soft px-4 py-3">
      <h3 className="text-[14px] font-semibold text-ink">{title}</h3>
      {helper && <p className="max-w-[55%] text-right text-[11px] text-ink-3">{helper}</p>}
    </div>
  );
}

export function PanelFooter({ dataset, action }: { dataset: string; action?: ReactNode }) {
  return (
    <div className="flex items-center justify-between px-4 py-2">
      <SourceChip dataset={dataset} />
      {action}
    </div>
  );
}
