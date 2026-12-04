"use client";

import { useEffect, useState } from "react";
import { clsx } from "clsx";
import { useAppDispatch, useAppSelector } from "@/lib/hooks/redux";
import { loadTeams } from "@/store/slices/teamsSlice";
import { Panel, PanelHeader, PanelBody, PanelFooter } from "@/components/ui/Panel";
import { SyncBars } from "@/components/charts/SyncBars";
import { formatIndianNumber } from "@/lib/utils/format";

function syncPill(days: number) {
  if (days >= 2) return { cls: "bg-bad-bg text-bad", label: `${days.toFixed(1)} days ago` };
  if (days >= 1) return { cls: "bg-warn-bg text-[#9a6210]", label: `${days.toFixed(1)} days ago` };
  return { cls: "bg-ok-bg text-ok", label: `${Math.round(days * 24)} h ago` };
}

export function TeamsDataPage() {
  const dispatch = useAppDispatch();
  const { data, status } = useAppSelector((s) => s.teams);
  const filters = useAppSelector((s) => s.filters);
  const session = useAppSelector((s) => s.auth.session);
  const [role, setRole] = useState("All roles");

  useEffect(() => {
    if (!session) return;
    dispatch(loadTeams({ filters, scope: session.scope }));
  }, [dispatch, filters, session]);

  if (status === "failed") {
    return <div className="flex h-64 items-center justify-center text-sm text-bad">Could not load team data.</div>;
  }
  if (!data) {
    return <div className="flex h-64 items-center justify-center text-sm text-ink-3">Loading team data…</div>;
  }

  const matching = role === "All roles" ? data.users : data.users.filter((u) => u.role === role);
  // A page of users, as the real list endpoint will return (brief 12.2, item 19).
  const PAGE_SIZE = 25;
  const users = matching.slice(0, PAGE_SIZE);

  return (
    <div className="space-y-4">
      <Panel>
        <PanelHeader
          title="Block team status: last sync, activity and data checks"
          helper={`${data.notSynced} of ${data.totalTeams} not synced in 24 h · ${formatIndianNumber(data.villagesWithData)} villages with data`}
        />
        <PanelBody>
          <div className="mb-1 text-[11.5px] text-ink-3">
            Days since last sync, longest first (top {data.syncBars.length}) · dashed line = 1 day
          </div>
          <SyncBars rows={data.syncBars} />

          <div className="mt-3 max-h-[420px] overflow-auto">
            <table className="w-full min-w-[900px] text-[12.5px]">
              <thead>
                <tr className="border-b border-line text-left text-[11px] text-ink-3">
                  <th className="sticky top-0 bg-panel px-3 py-2 font-medium">Block team</th>
                  <th className="px-3 py-2 font-medium">TB unit · district</th>
                  <th className="px-3 py-2 font-medium">Last sync</th>
                  <th className="px-3 py-2 font-medium">Sync status</th>
                  <th className="px-3 py-2 font-medium">Last field day</th>
                  <th className="px-3 py-2 text-right font-medium">Field days</th>
                  <th className="px-3 py-2 text-right font-medium">Screened</th>
                  <th className="px-3 py-2 font-medium">Data checks</th>
                </tr>
              </thead>
              <tbody>
                {data.teamStatus.map((row) => {
                  const pill = syncPill(row.daysSinceSync);
                  return (
                    <tr key={row.team} className="border-b border-line-soft last:border-0">
                      <td className="px-3 py-2 font-medium">{row.team}</td>
                      <td className="px-3 py-2 text-ink-3">{row.tuDistrict}</td>
                      <td className="px-3 py-2 whitespace-nowrap">{row.lastSync}</td>
                      <td className="px-3 py-2">
                        <span className={clsx("inline-block rounded-md px-1.5 py-0.5 text-[11px] font-medium", pill.cls)}>
                          {pill.label}
                        </span>
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">{row.lastFieldDay}</td>
                      <td className="px-3 py-2 text-right tnum">{row.fieldDays}</td>
                      <td className="px-3 py-2 text-right tnum">{formatIndianNumber(row.screened)}</td>
                      <td className={clsx("px-3 py-2 text-[12px]", row.checksClean ? "text-ink-3" : "font-medium text-bad")}>
                        {row.dataChecks}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </PanelBody>
        <PanelFooter sources={["TBMJA_Lastsyncdate", "TBMJA_data"]} />
      </Panel>

      <Panel>
        <PanelHeader
          title="Users & roles · Stop TB service"
          helper={`${data.totalUsers} users · ${data.inactiveUsers} inactive`}
          action={<button className="ml-3 font-medium text-primary hover:underline">Download CSV</button>}
        />

        <div className="flex flex-wrap gap-1.5 border-b border-line-soft px-4 py-3">
          {["All roles", ...data.roles].map((r) => (
            <button
              key={r}
              onClick={() => setRole(r)}
              className={clsx(
                "rounded-full border px-2.5 py-1 text-[11.5px] transition-colors",
                role === r
                  ? "border-primary bg-primary text-white"
                  : "border-line bg-panel text-ink-2 hover:border-primary/50"
              )}
            >
              {r}
            </button>
          ))}
        </div>

        <PanelBody className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] text-[12.5px]">
              <thead>
                <tr className="border-b border-line text-left text-[11px] text-ink-3">
                  <th className="px-4 py-2 font-medium">Name</th>
                  <th className="px-4 py-2 font-medium">Employee ID</th>
                  <th className="px-4 py-2 font-medium">Username</th>
                  <th className="px-4 py-2 font-medium">Role</th>
                  <th className="px-4 py-2 font-medium">Block · district</th>
                  <th className="px-4 py-2 font-medium">Contact</th>
                  <th className="px-4 py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.employeeId} className="border-b border-line-soft last:border-0">
                    <td className="px-4 py-1.5 font-medium">{user.name}</td>
                    <td className="px-4 py-1.5 font-mono text-[11px] text-ink-3">{user.employeeId}</td>
                    <td className="px-4 py-1.5 font-mono text-[11px] text-ink-2">{user.username}</td>
                    <td className="px-4 py-1.5">{user.role}</td>
                    <td className="px-4 py-1.5 text-ink-3">{user.blockDistrict}</td>
                    <td className="px-4 py-1.5 font-mono text-[11px]">{user.maskedContact}</td>
                    <td className="px-4 py-1.5">
                      <span className={clsx(
                        "inline-block rounded-md px-1.5 py-0.5 text-[11px] font-medium",
                        user.active ? "bg-ok-bg text-ok" : "bg-base text-ink-3"
                      )}>
                        {user.active ? "Active" : "Inactive"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {matching.length > users.length && (
            <div className="border-t border-line-soft px-4 py-2 text-[11.5px] text-ink-3">
              Showing {users.length} of {matching.length} users.
              <button className="ml-2 font-medium text-primary hover:underline">Load more</button>
            </div>
          )}
        </PanelBody>
        <PanelFooter sources={["Admin & User info"]} />
      </Panel>

      <p className="text-[11px] text-ink-3">
        These are field job roles from the Employee Master, not the dashboard access roles that
        control what each login can see — the brief keeps the two separate (section 7.2).
      </p>
    </div>
  );
}
