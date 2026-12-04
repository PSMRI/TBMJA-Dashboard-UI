import { clsx } from "clsx";
import { formatIndianNumber } from "@/lib/utils/format";
import type { ActionTile as ActionTileType } from "@/types/overview";

export function ActionTile({ tile, onClick }: { tile: ActionTileType; onClick?: () => void }) {
  return (
    <button
      onClick={onClick}
      className={clsx(
        "group flex items-center justify-between gap-3 rounded-xl border border-line bg-gradient-to-r to-panel px-4 py-3 text-left shadow-[var(--shadow)] hover:border-primary/50",
        tile.severity === "red" ? "from-bad-bg" : "from-warn-bg"
      )}
    >
      <div className="min-w-0">
        <div className="text-[12.5px] font-medium text-ink">{tile.label}</div>
        <div className="text-[11.5px] text-ink-3">{tile.subLabel}</div>
      </div>
      <div className="flex items-center gap-2">
        <span
          className={clsx(
            "text-[26px] font-semibold leading-none tnum",
            tile.severity === "red" ? "text-bad" : "text-[#9a6210]"
          )}
        >
          {formatIndianNumber(tile.count)}
        </span>
        <span className="text-primary opacity-40 group-hover:opacity-100">→</span>
      </div>
    </button>
  );
}
