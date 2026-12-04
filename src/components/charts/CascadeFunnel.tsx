import { formatIndianNumber } from "@/lib/utils/format";
import type { FunnelStage } from "@/types/overview";

const TONE_VAR: Record<NonNullable<FunnelStage["tone"]>, string> = {
  blue: "var(--chart-blue)",
  warn: "var(--warn)",
  ok: "var(--ok)",
};

/**
 * Centred horizontal bars. Widths are SCALED (not linear to the count) so the
 * small later stages stay visible; the exact count is printed on every bar and
 * the loss out of each step is a clickable annotation on the right.
 */
export function CascadeFunnel({ stages }: { stages: FunnelStage[] }) {
  return (
    <div className="space-y-1.5" role="img" aria-label="TB care cascade funnel">
      {stages.map((stage) => {
        const tone = TONE_VAR[stage.tone ?? "blue"];
        return (
          <div
            key={stage.stage}
            className="grid grid-cols-[120px_minmax(0,1fr)_150px] items-center gap-3 text-[12.5px] max-md:grid-cols-[96px_minmax(0,1fr)]"
          >
            <div className="text-right text-ink-2">{stage.stage}</div>

            <div className="relative h-8">
              <div
                className="absolute inset-y-0 left-1/2 flex -translate-x-1/2 items-center justify-center rounded-md text-[12.5px] font-semibold text-white tnum shadow-sm transition-all"
                title={`${stage.stage}: ${formatIndianNumber(stage.count)}`}
                style={{
                  width: `${stage.widthPct}%`,
                  background: `linear-gradient(90deg, color-mix(in srgb, ${tone} 82%, #000), ${tone})`,
                }}
              >
                <span className="px-2 drop-shadow-sm">{formatIndianNumber(stage.count)}</span>
              </div>
            </div>

            <div className="max-md:col-span-2 max-md:pl-[108px]">
              {stage.rateLabel && (
                <span className="font-semibold tnum" style={{ color: stage.rateMuted ? "var(--ink-2)" : tone }}>
                  {stage.rateLabel}
                </span>
              )}
              {stage.lossLabel && (
                <button className="ml-2 text-[11.5px] font-medium text-bad hover:underline">
                  {stage.lossLabel}
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
