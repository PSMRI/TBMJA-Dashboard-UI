"use client";

import { useEffect } from "react";
import { useAppDispatch, useAppSelector } from "@/lib/hooks/redux";
import { loadMatrix } from "@/store/slices/matrixSlice";
import { ScreenedMatrix } from "./ScreenedMatrix";
import { UnscreenedPanel } from "./UnscreenedPanel";

export function MatrixPage() {
  const dispatch = useAppDispatch();
  const { data, status } = useAppSelector((s) => s.matrix);
  const filters = useAppSelector((s) => s.filters);
  const session = useAppSelector((s) => s.auth.session);

  useEffect(() => {
    if (!session) return;
    dispatch(loadMatrix({ filters, scope: session.scope }));
  }, [dispatch, filters, session]);

  if (status === "failed") {
    return <div className="flex h-64 items-center justify-center text-sm text-bad">Could not load the screening matrix.</div>;
  }
  if (!data) {
    return <div className="flex h-64 items-center justify-center text-sm text-ink-3">Loading screening matrix…</div>;
  }

  return (
    <div className="space-y-4">
      <ScreenedMatrix data={data} />
      <UnscreenedPanel data={data} />
      <p className="text-[11px] text-ink-3">
        Coverage is shown as a count and as a percentage of the group it applies to. Selecting a
        cell opens the beneficiary list for that group and outcome.
      </p>
    </div>
  );
}
