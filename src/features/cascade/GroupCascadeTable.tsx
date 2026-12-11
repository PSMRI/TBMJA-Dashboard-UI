import { formatIndianNumber, formatPercent } from "@/lib/utils/format";
import { ShareByStage } from "@/components/charts/ShareByStage";
import type { CascadeGroupRow } from "@/types/cascade";

/** Shared by "Cascade by sex" and "Cascade by age group" — same columns. */
export function GroupCascadeTable({ rows }: { rows: CascadeGroupRow[] }) {
  return (
    <div>
      <ShareByStage rows={rows} />

      <div className="mt-2 overflow-x-auto">
      <table className="w-full min-w-[540px] text-[12.5px]">
        <thead>
          <tr className="border-b border-line text-left text-[11px] text-ink-3">
            <th className="pb-2 pr-2 font-medium">Group</th>
            <th className="pb-2 pr-3 text-right font-medium">Enumerated</th>
            <th className="pb-2 pr-3 text-right font-medium">Screened</th>
            <th className="pb-2 pr-3 text-right font-medium">Coverage</th>
            <th className="pb-2 pr-3 text-right font-medium">Presumptive</th>
            <th className="pb-2 pr-3 text-right font-medium">% of screened</th>
            <th className="pb-2 pr-3 text-right font-medium">Started treatment*</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.group} className="border-b border-line-soft last:border-0">
              <td className="py-2 pr-2 font-medium">{row.group}</td>
              <td className="py-2 pr-2 text-right tnum">
                {formatIndianNumber(row.enumerated)}
                {row.enumeratedShare !== null && <span className="ml-1 text-[11px] text-ink-3">{Math.round(row.enumeratedShare)}%</span>}
              </td>
              <td className="py-2 pr-2 text-right tnum">
                {formatIndianNumber(row.screened)}
                <span className="ml-1 text-[11px] text-ink-3">{Math.round(row.screenedShare)}%</span>
              </td>
              <td className="py-2 pr-2 text-right tnum">{formatPercent(row.coverage)}</td>
              <td className="py-2 pr-2 text-right tnum">{formatIndianNumber(row.presumptive)}</td>
              <td className="py-2 pr-2 text-right tnum">{formatPercent(row.presumptivePct)}</td>
              <td className="py-2 pr-2 text-right tnum">{formatIndianNumber(row.startedTreatment)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>

      <p className="mt-2 text-[11px] text-ink-3">
        * Bacteriologically confirmed TB started on treatment (indicator 3.0), as on the live
        dashboard. Small % next to a count = its share of the total.
      </p>
    </div>
  );
}
