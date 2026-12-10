"use client";

import { useProgrammeMatrix } from "./useProgrammeMatrix";
import { ScreenedMatrix } from "./ScreenedMatrix";
import { UnscreenedPanel } from "./UnscreenedPanel";

export function MatrixPage() {
  const { data, status, error } = useProgrammeMatrix();

  if (status === "failed") {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-1 text-sm text-bad">
        <span>Could not load the screening matrix.</span>
        {error && <span className="text-xs text-ink-3">{error}</span>}
      </div>
    );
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
