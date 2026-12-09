import type { Benchmark } from "@/types/overview";

const STATUS_VAR: Record<Benchmark["status"], string> = {
  green: "var(--ok)",
  amber: "var(--warn)",
  red: "var(--bad)",
  blue: "var(--chart-blue)",
};

// Geometry matched to the prototype: 140x78 surface, arc centred at (70, 73),
// ring from radius 48 to 64 (a 16px band centred on radius 56).
const CX = 70;
const CY = 73;
const R = 56;
const BAND = 16;

/** Fraction 0..1 along the gauge -> a point at the given radius. */
function pointAt(frac: number, radius: number) {
  const theta = Math.PI * (1 - frac); // 0 -> left (180deg), 1 -> right (0deg)
  return { x: CX + radius * Math.cos(theta), y: CY - radius * Math.sin(theta) };
}

function arcPath(fromFrac: number, toFrac: number) {
  const from = pointAt(fromFrac, R);
  const to = pointAt(toFrac, R);
  // Every arc here spans at most 180deg, so it is always the minor arc.
  return `M ${from.x} ${from.y} A ${R} ${R} 0 0 1 ${to.x} ${to.y}`;
}

/**
 * Semi-circle gauge drawn as plain SVG rather than through a chart library, so
 * the benchmark tick sits exactly on the ring: it is a radial line in the same
 * coordinate space, not a rotated DOM element guessing at the position.
 */
export function BenchmarkGauge({ benchmark }: { benchmark: Benchmark }) {
  const scaleMax = benchmark.scaleMax ?? 100;
  const clamp = (v: number) => Math.max(0, Math.min(v / scaleMax, 1));

  const valueFrac = benchmark.value === null ? 0 : clamp(benchmark.value);
  const benchmarkFrac = clamp(benchmark.benchmark);

  // The tick crosses the band, sticking out slightly on each side.
  const tickInner = pointAt(benchmarkFrac, R - BAND / 2 - 2);
  const tickOuter = pointAt(benchmarkFrac, R + BAND / 2 + 2);

  return (
    <div className="flex flex-col items-center rounded-lg border border-line-soft bg-base/40 px-2 pb-2 pt-1">
      <div
        className="relative h-[78px] w-[140px]"
        role="img"
        aria-label={`${benchmark.label} ${benchmark.value === null ? "—" : benchmark.value.toFixed(1)}${benchmark.unit}, benchmark ${benchmark.benchmark}${benchmark.unit}`}
      >
        <svg viewBox="0 0 140 78" className="h-full w-full">
          <path d={arcPath(0, 1)} fill="none" stroke="var(--line-soft)" strokeWidth={BAND} />
          {valueFrac > 0 && (
            <path
              d={arcPath(0, valueFrac)}
              fill="none"
              stroke={STATUS_VAR[benchmark.status]}
              strokeWidth={BAND}
            />
          )}
          <line
            x1={tickInner.x}
            y1={tickInner.y}
            x2={tickOuter.x}
            y2={tickOuter.y}
            stroke="var(--ink)"
            strokeWidth={2}
          />
        </svg>

        <div className="absolute bottom-0 left-0 right-0 text-center text-[19px] font-semibold leading-none tnum">
          {benchmark.value === null ? "—" : benchmark.value.toFixed(1)}
          {benchmark.value !== null && benchmark.unit}
        </div>
      </div>

      <div className="mt-1.5 text-center text-[12px] font-medium leading-tight">{benchmark.label}</div>
      <div className="text-center text-[10.5px] leading-tight text-ink-3">{benchmark.aimLabel}</div>
    </div>
  );
}
