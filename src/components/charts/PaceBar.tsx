import { formatIndianNumber } from "@/lib/utils/format";
import type { PaceVsTarget } from "@/types/overview";

function paceStatus(pacePct: number): "ok" | "warn" | "bad" {
  if (pacePct >= 95) return "ok";
  if (pacePct >= 80) return "warn";
  return "bad";
}

const PACE_COLOR = {
  ok: "var(--ok)",
  warn: "var(--warn)",
  bad: "var(--bad)",
};

/**
 * Bar = actual as a % of the full-quarter target. The black tick marks where
 * an even pace would be today; the pill is actual ÷ expected-by-today.
 * Green >= 95% of pace · amber 80-95% · red below 80%.
 */
export function PaceBar({ datum }: { datum: PaceVsTarget }) {
  const available = datum.actual !== null && datum.target !== null && datum.expectedToday !== null;
  const actualPct = available && datum.target! > 0 ? Math.min((datum.actual! / datum.target!) * 100, 100) : 0;
  const expectedValue = available ? (datum.target! * datum.expectedToday!) / 100 : 0;
  const pacePct = available ? expectedValue > 0 ? (datum.actual! / expectedValue) * 100 : 0 : null;
  const status = pacePct === null ? "warn" : paceStatus(pacePct);

  return (
    <div className="flex flex-col gap-1 py-1.5">
      <div className="flex items-baseline justify-between gap-3 text-[12.5px]">
        <span className="flex items-baseline gap-2">
          <span className="font-mono text-[11px] text-ink-3">{datum.id}</span>
          <span className="text-ink-2">{datum.indicator}</span>
        </span>
        <span className="flex items-baseline gap-2 whitespace-nowrap">
          <span
            className="rounded-md px-1.5 py-0.5 text-[11px] font-semibold tnum"
            style={{
              backgroundColor: `color-mix(in srgb, ${PACE_COLOR[status]} 14%, white)`,
              color: PACE_COLOR[status],
            }}
          >
            {pacePct === null ? "—" : `${pacePct.toFixed(0)}%`}
          </span>
          <span className="tnum text-ink-3">
            {formatIndianNumber(datum.actual)} / {formatIndianNumber(datum.target)}
          </span>
        </span>
      </div>

      <div className="relative h-2.5 w-full rounded-full bg-base">
        <div
          className="h-full rounded-full"
          style={{ width: `${actualPct}%`, backgroundColor: PACE_COLOR[status] }}
        />
        <div
          className="absolute top-[-3px] h-[16px] w-0.5 bg-ink"
          style={{ left: `${datum.expectedToday ?? 0}%`, visibility: datum.expectedToday === null ? "hidden" : undefined }}
          title="Expected by today"
        />
      </div>
    </div>
  );
}
