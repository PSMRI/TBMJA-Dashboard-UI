"use client";

import { Panel, PanelHeader, PanelBody, PanelFooter } from "@/components/ui/Panel";
import { ChartInfo } from "@/components/ui/ChartInfo";
import { formatIndianNumber, formatPercent } from "@/lib/utils/format";
import type { MatrixData } from "@/types/matrix";

/** DB-23: unscreened population, broken down and with recorded reasons. */
export function UnscreenedPanel({ data }: { data: MatrixData }) {
  const { unscreened } = data;

  const Bar = ({ pct }: { pct: number }) => (
    <span className="block h-1.5 w-full rounded-full bg-base">
      <span
        className="block h-full rounded-full bg-warn"
        style={{ width: `${Math.min(pct, 100)}%` }}
      />
    </span>
  );

  return (
    <Panel>
      <PanelHeader
        title="Unscreened population"
        info={<ChartInfo source="unscreened" />}
        helper={`${formatIndianNumber(unscreened.total)} people · enumerated minus screened`}
      />
      <PanelBody>
        <div className="grid gap-6 lg:grid-cols-2">
          <div>
            <div className="mb-2 text-[11px] font-semibold text-ink-2">BY GROUP</div>
            <table className="w-full text-[12.5px]">
              <tbody>
                {unscreened.groups.map((g) => (
                  <tr key={g.label} className="border-b border-line-soft last:border-0">
                    <td className="py-2 pr-3">{g.label}</td>
                    <td className="w-28 py-2 pr-3"><Bar pct={g.pct} /></td>
                    <td className="py-2 pr-3 text-right font-medium tnum">
                      {formatIndianNumber(g.count)}
                    </td>
                    <td className="w-14 py-2 text-right text-[11px] text-ink-3 tnum">
                      {formatPercent(g.pct)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-[11px] text-ink-3">
              Pregnant women are a sub-group of the female count, shown separately.
              {/* `note` exists only on live data; demo markup is unchanged. */}
              {unscreened.note !== undefined && " Children also overlap the sex rows, so the percentages add up to more than 100%."}
            </p>
          </div>

          <div>
            <div className="mb-2 text-[11px] font-semibold text-ink-2">REASON RECORDED</div>
            <table className="w-full text-[12.5px]">
              <tbody>
                {unscreened.reasons.map((r) => (
                  <tr key={r.label} className="border-b border-line-soft last:border-0">
                    <td className="py-2 pr-3">{r.label}</td>
                    <td className="w-28 py-2 pr-3"><Bar pct={r.pct} /></td>
                    <td className="py-2 pr-3 text-right font-medium tnum">
                      {formatIndianNumber(r.count)}
                    </td>
                    <td className="w-14 py-2 text-right text-[11px] text-ink-3 tnum">
                      {formatPercent(r.pct)}
                    </td>
                  </tr>
                ))}
                {unscreened.reasons.length === 0 && (
                  <tr>
                    <td className="py-6 text-center text-ink-3">No reasons recorded.</td>
                  </tr>
                )}
              </tbody>
            </table>
            {unscreened.note && <p className="mt-2 text-[11px] text-ink-3">{unscreened.note}</p>}
          </div>
        </div>
      </PanelBody>
      <PanelFooter sources={["TBMJA_data"]} />
    </Panel>
  );
}
