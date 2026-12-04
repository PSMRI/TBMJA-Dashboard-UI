"use client";

import { useEffect } from "react";
import { useAppDispatch, useAppSelector } from "@/lib/hooks/redux";
import { loadNeedsAction } from "@/store/slices/needsActionSlice";
import { Panel, PanelHeader, PanelBody, PanelFooter } from "@/components/ui/Panel";
import { QueueCard } from "@/components/panels/QueueCard";
import { TeamBacklogBar } from "@/components/charts/TeamBacklogBar";
import { clsx } from "clsx";

export function NeedsActionPage() {
  const dispatch = useAppDispatch();
  const { data, status } = useAppSelector((s) => s.needsAction);
  const filters = useAppSelector((s) => s.filters);
  const session = useAppSelector((s) => s.auth.session);

  useEffect(() => {
    if (!session) return;
    dispatch(loadNeedsAction({ filters, scope: session.scope }));
  }, [dispatch, filters, session]);

  if (status === "failed") {
    return <div className="flex h-64 items-center justify-center text-sm text-bad">Could not load work queues.</div>;
  }
  if (!data) {
    return <div className="flex h-64 items-center justify-center text-sm text-ink-3">Loading work queues…</div>;
  }

  return (
    <div className="space-y-4">
      <p className="text-[13px] text-ink-2">
        Open items for the selected geography across the whole campaign, oldest first. The period
        filter does not hide open items.
      </p>

      <div className="grid gap-4 lg:grid-cols-2">
        {data.queues.map((queue) => (
          <QueueCard key={queue.id} queue={queue} />
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        {data.supportingLists.map((list) => (
          <Panel key={list.id}>
            <PanelHeader title={list.title} helper={list.subtitle} />
            <PanelBody className="p-0">
              {list.id === "block-team-followup" && (
                <div className="px-4 pt-3">
                  <div className="mb-1 text-[11.5px] text-ink-3">
                    People diagnosed but not on treatment, by block team (top 10)
                  </div>
                  <TeamBacklogBar rows={data.teamBacklog} />
                </div>
              )}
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
                    {list.rows.map((row) => (
                      <tr key={`${list.id}-${row.name}`} className="border-t border-line-soft">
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
            </PanelBody>
            <PanelFooter sources={list.sources} />
          </Panel>
        ))}
      </div>
    </div>
  );
}
