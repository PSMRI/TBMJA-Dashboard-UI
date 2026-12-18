"use client";

import { useProgrammeNeedsAction } from "./useProgrammeNeedsAction";
import { Panel, PanelHeader, PanelBody, PanelFooter } from "@/components/ui/Panel";
import { QueueCard } from "@/components/panels/QueueCard";
import { TeamBacklogBar } from "@/components/charts/TeamBacklogBar";
import { ChartInfo } from "@/components/ui/ChartInfo";
import { clsx } from "clsx";
import { Paginated } from "@/components/ui/Paginated";

/** Rows a list shows at a time. */
const LIST_PAGE_SIZE = 10;

export function NeedsActionPage() {
  const { data, status, error, context, partialError } = useProgrammeNeedsAction();

  if (status === "failed") {
    return <div className="flex h-64 items-center justify-center text-sm text-bad">Could not load work queues.{error ? ` ${error}` : ""}</div>;
  }
  if (!data) {
    return <div className="flex h-64 items-center justify-center text-sm text-ink-3">Loading work queues…</div>;
  }

  return (
    <div className="space-y-4">
      <p className="text-[13px] text-ink-2">
        Open items for the selected geography across the whole campaign, oldest first. Choose whether
        dates follow registration or screening.
      </p>

      {partialError && <p className="text-[12px] text-bad">Some panels could not be loaded. {partialError}</p>}

      <div className="grid gap-4 lg:grid-cols-2">
        {data.queues.map((queue) => (
          <QueueCard key={queue.id} queue={queue} info={queue.key ? <ChartInfo source="followup" scope={`lists.${queue.key}`} context={context} /> : undefined} />
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        {data.supportingLists.map((list) => (
          <Panel key={list.id}>
            <PanelHeader title={list.title} helper={list.subtitle} info={list.explainScope ? <ChartInfo source="followup" scope={list.explainScope} context={context} /> : undefined} />
            <PanelBody className="p-0">
              {list.id === "block-team-followup" && data.teamBacklog.length > 0 && (
                <div className="px-4 pt-3">
                  <div className="mb-1 text-[11.5px] text-ink-3">
                    People diagnosed but not on treatment, by block team (top 10)
                  </div>
                  <TeamBacklogBar rows={data.teamBacklog} />
                </div>
              )}
              {list.unavailable ? (
                <p className="px-4 py-6 text-center text-[12px] text-ink-3">{list.unavailable}</p>
              ) : (
              <Paginated items={list.rows} pageSize={LIST_PAGE_SIZE} resetKey={list.id} noun="rows">
              {(rows) => (
              <div className="overflow-x-auto">
                <table className="w-full text-[12.5px]">
                  <thead>
                    <tr className="text-left text-[11px] text-ink-3">
                      <th className="px-4 py-1.5 font-medium">{list.columns[0]}</th>
                      <th className="px-4 py-1.5 font-medium">{list.columns[1]}</th>
                      <th className="px-4 py-1.5 text-right font-medium">{list.columns[2]}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => (
                      <tr key={`${list.id}-${row.key ?? row.name}`} className="border-t border-line-soft">
                        <td className="px-4 py-1.5 font-medium">{row.name}</td>
                        <td className="px-4 py-1.5 text-ink-3">{row.context}</td>
                        <td
                          className={clsx(
                            "px-4 py-1.5 text-right tnum",
                            row.emphasis ? "font-semibold text-bad" : "font-medium"
                          )}
                        >
                          {row.value}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              )}
              </Paginated>
              )}
            </PanelBody>
            <PanelFooter sources={list.sources} />
          </Panel>
        ))}
      </div>
    </div>
  );
}
