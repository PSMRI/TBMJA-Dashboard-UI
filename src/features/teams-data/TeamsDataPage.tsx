"use client";

import { clsx } from "clsx";
import { Panel, PanelHeader, PanelBody, PanelFooter } from "@/components/ui/Panel";
import { useProgrammeUsers } from "./useProgrammeUsers";

export function TeamsDataPage() {
  const people = useProgrammeUsers();
  const users = people.users;

  return (
    <div className="space-y-4">
      <Panel>
        <PanelHeader
          title="Users & roles · Stop TB service"
          helper={people.error ? undefined : `${people.total} users`}
        />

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
                  <tr key={user.id ?? user.employeeId} className="border-b border-line-soft last:border-0">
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
          {people.error && <div className="border-t border-line-soft px-4 py-3 text-sm text-bad">Could not load users. {people.error}</div>}
          {people.loading && <div className="border-t border-line-soft px-4 py-3 text-sm text-ink-3">Loading users…</div>}
          {people.hasMore && (
            <div className="border-t border-line-soft px-4 py-2 text-[11.5px] text-ink-3">
              Showing {people.users.length} of {people.total} users.
              <button onClick={people.loadMore} disabled={people.loadingMore} className="ml-2 font-medium text-primary hover:underline disabled:opacity-50">
                {people.loadingMore ? "Loading…" : "Load more"}
              </button>
            </div>
          )}
        </PanelBody>
        <PanelFooter sources={["Admin & User info"]} />
      </Panel>

      <Panel>
        <PanelHeader title="Block team status: last sync, activity and data checks" />
        <PanelBody><div className="py-6 text-center text-sm text-ink-3">Not available yet: the API does not report team sync status.</div></PanelBody>
      </Panel>

      <p className="text-[11px] text-ink-3">
        These are field job roles from the Employee Master, not the dashboard access roles that
        control what each login can see — the brief keeps the two separate (section 7.2).
      </p>
    </div>
  );
}
