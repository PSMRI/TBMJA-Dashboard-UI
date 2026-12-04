import { clsx } from "clsx";
import type { StatusBand } from "@/types/overview";

const LABELS: Record<StatusBand, string> = {
  green: "On track",
  amber: "Needs attention",
  red: "Below benchmark",
  blue: "Monitor",
};

const STYLES: Record<StatusBand, string> = {
  green: "bg-ok-bg text-ok",
  amber: "bg-warn-bg text-[#9a6210]",
  red: "bg-bad-bg text-bad",
  blue: "bg-primary/10 text-primary",
};

export function StatusPill({ status, label }: { status: StatusBand; label?: string }) {
  return (
    <span className={clsx("inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium", STYLES[status])}>
      {label ?? LABELS[status]}
    </span>
  );
}
