import { formatIndianNumber } from "@/lib/utils/format";
import type { DonutSlice } from "@/types/overview";

// Matches the prototype: 132x132 box, ring from radius 44 to 64 (20px band
// centred on radius 54).
const SIZE = 132;
const C = SIZE / 2;
const R = 54;
const BAND = 20;
const CIRCUMFERENCE = 2 * Math.PI * R;

/**
 * Drawn as one stroked circle per slice using stroke-dasharray rather than a
 * chart library, so the ring is always perfectly concentric with the centre
 * label and every slice shares the exact same radius.
 */
export function Donut({
  slices,
  centreValue,
  centreLabel,
}: {
  slices: DonutSlice[];
  centreValue: number | null;
  centreLabel: string;
}) {
  const available = slices.every((slice) => slice.value !== null);
  const total = slices.reduce((sum, s) => sum + (s.value ?? 0), 0);

  const arcs = slices.reduce<(DonutSlice & { length: number; offset: number })[]>((arcs, slice) => {
    const fraction = available && total > 0 ? (slice.value ?? 0) / total : 0;
    const length = fraction * CIRCUMFERENCE;
    const previous = arcs.at(-1);
    return [...arcs, { ...slice, length, offset: previous ? previous.offset + previous.length : 0 }];
  }, []);

  return (
    <div className="flex items-center gap-4">
      <div className="relative h-[132px] w-[132px] shrink-0" role="img" aria-label={centreLabel}>
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="h-full w-full">
          {/* -90deg so the first slice starts at twelve o'clock. */}
          <g transform={`rotate(-90 ${C} ${C})`}>
            <circle cx={C} cy={C} r={R} fill="none" stroke="var(--line-soft)" strokeWidth={BAND} />
            {arcs.map((arc) => (
              <circle
                key={arc.label}
                cx={C}
                cy={C}
                r={R}
                fill="none"
                stroke={arc.color}
                strokeWidth={BAND}
                strokeDasharray={`${arc.length} ${CIRCUMFERENCE - arc.length}`}
                strokeDashoffset={-arc.offset}
              />
            ))}
          </g>
        </svg>

        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
          <div>
            <div className="text-[20px] font-semibold leading-none tnum">
              {formatIndianNumber(centreValue)}
            </div>
            <div className="mt-0.5 text-[10.5px] text-ink-3">{centreLabel}</div>
          </div>
        </div>
      </div>

      <ul className="min-w-0 space-y-1.5 text-[12.5px]">
        {slices.map((slice) => (
          <li key={slice.label} className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: slice.color }} />
            <span className="text-ink-2">{slice.label}</span>
            <span className="ml-auto pl-3 font-semibold tnum">{formatIndianNumber(slice.value)}</span>
            <span className="w-11 text-right text-[11px] text-ink-3 tnum">
              {!available ? "—" : `${total ? Math.round(((slice.value ?? 0) / total) * 100) : 0}%`}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
