import clsx from "clsx";
import { formatIndianNumber } from "@/lib/utils/format";
import type { FunnelStage } from "@/types/overview";

type Tone = NonNullable<FunnelStage["tone"]>;

const TONE: Record<Tone, { color: string; bg: string }> = {
  blue: { color: "var(--chart-blue)", bg: "var(--base)" },
  warn: { color: "var(--warn)", bg: "var(--warn-bg)" },
  ok: { color: "var(--ok)", bg: "var(--ok-bg)" },
};
/** Room kept after the longest bar for its count, so the number is never clipped or squeezed inside a short bar. */
const COUNT_ROOM = "4.5rem";

/**
 * Numbered stages with left-aligned bars on a track. Widths are SCALED (not
 * linear to the count) so the small later stages stay visible; the exact count
 * is printed after every bar and the loss out of each step is a clickable pill.
 */
export function CascadeFunnel({ stages }: { stages: FunnelStage[] }) {
  return (
    <div role="img" aria-label="TB care cascade funnel">
      <div className="mb-2 grid grid-cols-[150px_minmax(0,1fr)_150px] gap-3 text-[10.5px] font-semibold uppercase tracking-wide text-ink-3 max-md:grid-cols-[120px_minmax(0,1fr)]">
        <span className="pl-9">Cascade stage</span>
        <span>Count</span>
        <span className="text-right max-md:hidden">Conversion / gap</span>
      </div>
      <div className="space-y-2">
        {stages.map((stage, index) => {
          const tone = TONE[stage.tone ?? "blue"];
          const count = formatIndianNumber(stage.count);
          return (
            <div
              key={stage.stage}
              className="relative grid grid-cols-[150px_minmax(0,1fr)_150px] items-center gap-3 text-[12.5px] max-md:grid-cols-[120px_minmax(0,1fr)]"
            >
              {index < stages.length - 1 && <span aria-hidden className="absolute bottom-[-0.5rem] left-[11px] top-6 w-px bg-line" />}
              <div className="relative flex items-center gap-2.5 text-ink-2">
                <span className="relative z-10 grid h-6 w-6 shrink-0 place-items-center rounded-full border bg-panel text-[10.5px] font-semibold tnum"
                  style={{ borderColor: tone.color, color: tone.color }}>
                  {String(index + 1).padStart(2, "0")}
                </span>
                {stage.stage}
              </div>

              <div className="flex h-8 items-center gap-2 rounded-md bg-base" title={`${stage.stage}: ${count}`}>
                <div className="h-full shrink-0 rounded-md transition-all"
                  style={{ width: `calc((100% - ${COUNT_ROOM}) * ${stage.widthPct / 100})`, background: tone.color }} />
                <span className="whitespace-nowrap text-[12.5px] font-semibold text-ink tnum">{count}</span>
              </div>

              <div className="flex flex-col items-end gap-1 max-md:col-span-2 max-md:items-start max-md:pl-[132px]">
                {stage.rateLabel ? (
                  <span className={clsx("rounded-full border px-2 py-0.5 text-[11.5px] font-semibold tnum")}
                    style={{ color: stage.rateMuted ? "var(--ink-2)" : tone.color, background: tone.bg, borderColor: "color-mix(in srgb, currentColor 18%, transparent)" }}>
                    {stage.rateLabel}
                  </span>
                ) : !stage.lossLabel && <span className="text-ink-3">—</span>}
                {stage.lossLabel && (
                  <button className="rounded-full border border-bad/20 bg-bad-bg px-2 py-0.5 text-[11.5px] font-medium text-bad hover:underline">
                    {stage.lossLabel}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
