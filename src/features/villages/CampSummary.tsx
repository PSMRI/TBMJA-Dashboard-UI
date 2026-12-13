import { clsx } from "clsx";
import { Panel, PanelHeader, PanelBody, PanelFooter } from "@/components/ui/Panel";
import { formatIndianNumber, formatPercent } from "@/lib/utils/format";
import type { VillageSummary } from "@/types/villages";

/** Camp status pill — colour carries the same meaning across every screen. */
export function StatusPill({ status }: { status: string }) {
  const tone =
    status === "Conducted" ? "bg-ok-bg text-ok"
    : status === "Ongoing" ? "bg-primary/10 text-primary"
    : status === "Planned" ? "bg-base text-ink-2"
    : status === "Postponed" ? "bg-warn-bg text-[#9a6210]"
    : "bg-bad-bg text-bad";
  return (
    <span className={clsx("inline-block rounded-md px-2 py-0.5 text-[11px] font-medium", tone)}>
      {status}
    </span>
  );
}

function Field({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-[11px] text-ink-3">{label}</span>
      <span className="text-[14px] font-semibold text-ink tnum">{value}</span>
      {hint && <span className="text-[11px] text-ink-3">{hint}</span>}
    </div>
  );
}

/** DB-11 to DB-18: the camp summary for a single village. */
export function CampSummary({ summary }: { summary: VillageSummary }) {
  const daysVariance = summary.actualCampDays !== null && summary.estimatedCampDays !== null
    ? summary.actualCampDays - summary.estimatedCampDays : null;

  return (
    <Panel>
      <PanelHeader
        title={`${summary.name} — camp summary`}
        helper={summary.path}
        action={<span className="ml-3"><StatusPill status={summary.status} /></span>}
      />
      <PanelBody>
        {/* DB-11: reason is mandatory when not conducted or postponed. */}
        {summary.reason && (
          <div className={clsx(
            "mb-4 rounded-md border px-3 py-2 text-[12.5px]",
            summary.status === "Not conducted"
              ? "border-bad/30 bg-bad-bg text-bad"
              : "border-warn/30 bg-warn-bg text-[#9a6210]"
          )}>
            <b>Reason {summary.status === "Postponed" ? "postponed" : "not conducted"}:</b> {summary.reason}
          </div>
        )}

        <div className="grid gap-x-6 gap-y-4 sm:grid-cols-3 lg:grid-cols-4">
          <Field label="Camp team" value={summary.team} />
          <Field label="Total households" value={formatIndianNumber(summary.households)} />
          <Field
            label="Estimated population"
            value={formatIndianNumber(summary.estimatedPopulation)}
            hint="From microplanning"
          />
          <Field
            label="Enumerated population"
            value={formatIndianNumber(summary.enumeratedPopulation)}
            hint={`${formatPercent(summary.estimatedPopulation !== null && summary.estimatedPopulation > 0 ? (summary.enumeratedPopulation / summary.estimatedPopulation) * 100 : null)} of estimated`}
          />

          <Field label="Camp start" value={summary.campStart ?? "—"} />
          <Field
            label="Camp end"
            value={summary.campEnd ?? (summary.status === "Ongoing" ? "In progress" : "—")}
            hint={summary.campEnd === null && summary.status === "Ongoing" && summary.lastVisitDate ? `Last visit ${summary.lastVisitDate}` : undefined}
          />
          <Field label="Estimated camp days" value={summary.estimatedCampDays === null ? "—" : String(summary.estimatedCampDays)} />
          <Field
            label="Actual camp days"
            value={summary.actualCampDays ? String(summary.actualCampDays) : "—"}
            hint={summary.actualCampDays && daysVariance !== null
              ? daysVariance === 0 ? "On plan"
                : `${daysVariance > 0 ? "+" : ""}${daysVariance} vs plan`
              : undefined}
          />

          <Field
            label="Screened population"
            value={formatIndianNumber(summary.screened)}
            hint={`${formatPercent(summary.coverage)} coverage`}
          />
          <Field
            label="Unscreened population"
            value={formatIndianNumber(summary.unscreened)}
            hint="Enumerated − screened"
          />
          <Field
            label="Mop-up round"
            value={summary.mopUpRequired === null ? "—" : summary.mopUpRequired ? "Required" : "Not required"}
            hint={summary.mopUpRequired ? "Closed below 85% coverage" : undefined}
          />
        </div>
      </PanelBody>
      <PanelFooter sources={["TBMJA_data", "Microplanning"]} />
    </Panel>
  );
}
