import { clsx } from "clsx";
import type { ReactNode } from "react";
import Link from "next/link";
import { AgeingHistogram } from "@/components/charts/AgeingHistogram";
import { formatIndianNumber } from "@/lib/utils/format";
import type { NeedsActionQueue } from "@/types/needsAction";

export function QueueCard({ queue, info }: { queue: NeedsActionQueue; /** Optional ⓘ button (see ChartInfo), inside the title. */ info?: ReactNode }) {
  const tone = queue.severity === "bad" ? "text-bad" : "text-[#9a6210]";

  return (
    <section
      className={clsx(
        "min-w-0 rounded-md border bg-panel",
        queue.severity === "bad" ? "border-bad/40" : "border-warn/40"
      )}
    >
      <header className="flex items-start justify-between gap-3 border-b border-line-soft px-4 py-3">
        <div className="min-w-0">
          <h2 className="text-[13.5px] font-semibold">{queue.title}{info}</h2>
          <p className="text-[11.5px] text-ink-3" title={queue.rule}>{queue.subtitle}</p>
        </div>
        <div className="shrink-0 text-right">
          <div className={clsx("text-[26px] font-semibold leading-none tnum", tone)}>
            {formatIndianNumber(queue.count)}
          </div>
          {queue.over14Days !== null && (
            <div className={clsx("mt-1 text-[11px] font-medium", tone)}>
              {formatIndianNumber(queue.over14Days)} waiting &gt;14 days
            </div>
          )}
        </div>
      </header>

      {queue.ageing.length > 0 && (
        <div className="border-b border-line-soft px-4 pb-1 pt-1">
          <div className="text-[11px] text-ink-3">How long they have been waiting</div>
          <AgeingHistogram buckets={queue.ageing} />
        </div>
      )}

      {queue.unavailable ? (
        <p className="px-4 py-6 text-center text-[12px] text-ink-3">{queue.unavailable}</p>
      ) : (
      <div className="overflow-x-auto px-4 py-2">
        <table className="w-full text-[12.5px]">
          <thead>
            <tr className="text-left text-[11px] text-ink-3">
              <th className="py-1 pr-2 font-medium">Person</th>
              <th className="py-1 pr-2 font-medium">Village · team</th>
              <th className="py-1 pr-2 font-medium">Since</th>
              <th className="py-1 pr-2 font-medium">Waiting</th>
              <th className="py-1 pr-2 font-medium">{queue.detailHeader}</th>
            </tr>
          </thead>
          <tbody>
            {queue.rows.map((person) => (
              <tr key={person.beneficiaryId} className="border-t border-line-soft align-top">
                <td className="py-1.5 pr-2">
                  <div className="font-medium">{person.maskedName}</div>
                  <div className="text-[11px] text-ink-3">
                    {person.age !== null && person.sex !== null ? <>{person.beneficiaryId} · {person.age} {person.sex}</> : person.beneficiaryId}
                  </div>
                </td>
                <td className="py-1.5 pr-2">
                  <div>{person.village}</div>
                  <div className="text-[11px] text-ink-3">{person.team}</div>
                </td>
                <td className="py-1.5 pr-2 whitespace-nowrap">{person.since}</td>
                <td className={clsx("py-1.5 pr-2 font-semibold whitespace-nowrap", tone)}>
                  {person.waitingDays} d
                </td>
                <td className="py-1.5 pr-2 whitespace-nowrap">{person.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line-soft px-4 py-2">
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-ink-3">
          <span>Source:</span>
          {queue.sources.map((s) => (
            <span
              key={s}
              className="rounded-sm border border-line bg-base px-1.5 py-px font-mono text-[10.5px] text-ink-2"
            >
              {s}
            </span>
          ))}
        </div>
        {queue.href ? (
          <div className="flex items-center gap-3 text-[11.5px] font-medium">
            <Link href={queue.href} className="text-primary hover:underline">
              All {formatIndianNumber(queue.count)} →
            </Link>
          </div>
        ) : !queue.unavailable && (
          <div className="flex items-center gap-3 text-[11.5px] font-medium">
            <button className="text-primary hover:underline">Download CSV</button>
            <button className="text-primary hover:underline">
              All {formatIndianNumber(queue.count)} →
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
