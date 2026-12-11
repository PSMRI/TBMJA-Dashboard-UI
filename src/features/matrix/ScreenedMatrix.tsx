"use client";

import { clsx } from "clsx";
import { useRouter } from "next/navigation";
import { Panel, PanelHeader, PanelBody, PanelFooter } from "@/components/ui/Panel";
import { ChartInfo } from "@/components/ui/ChartInfo";
import { formatIndianNumber, formatPercent } from "@/lib/utils/format";
import type { MatrixData, MatrixRow } from "@/types/matrix";

const COLUMNS = [
  { key: "screened", label: "TB symptom screening done", pctKey: "screenedPct" },
  { key: "cxrDone", label: "Chest X-ray done", pctKey: "cxrPct" },
  { key: "truenatDone", label: "Truenat test done", pctKey: "truenatPct" },
] as const;

function Cell({ row, col, onOpen }: { row: MatrixRow; col: (typeof COLUMNS)[number]; onOpen: (row: MatrixRow, column: string) => void }) {
  const value = row[col.key];
  const pctValue = col.pctKey ? row[col.pctKey] : null;
  return (
    <td className="px-4 py-2 text-right">
      <button
        onClick={() => onOpen(row, col.key)}
        className="group inline-flex flex-col items-end rounded px-1 hover:bg-base focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        title={`Open the beneficiary list for ${row.label}`}
      >
        <span className="font-medium tnum text-ink group-hover:text-primary">
          {formatIndianNumber(value)}
        </span>
        {/* DB-21: coverage as a count AND as a percentage of the group. */}
        {pctValue != null && (
          <span className="text-[11px] text-ink-3 tnum">{formatPercent(pctValue)}</span>
        )}
      </button>
    </td>
  );
}

function Section({ title }: { title: string }) {
  return (
    <tr className="bg-base">
      <td colSpan={4} className="px-4 py-1.5 text-[11px] font-semibold text-ink-2">{title}</td>
    </tr>
  );
}

function Row({ row, onOpen }: { row: MatrixRow; onOpen: (row: MatrixRow, column: string) => void }) {
  return (
    <tr
      className={clsx(
        "border-b border-line-soft",
        row.excludedFromTotal && "bg-warn-bg/30",
        row.group === "total" && "border-t-2 border-line bg-base font-semibold"
      )}
    >
      <td className={clsx("px-4 py-2", row.excludedFromTotal && "italic")}>
        {row.label}
        {row.excludedFromTotal && (
          <span className="ml-2 rounded bg-warn-bg px-1.5 py-0.5 text-[10px] font-medium text-[#9a6210]">
            sub-group · not in total
          </span>
        )}
      </td>
      {COLUMNS.map((col) => <Cell key={col.key} row={row} col={col} onOpen={onOpen} />)}
    </tr>
  );
}

/** DB-19 to DB-22: the screened-population matrix. */
export function ScreenedMatrix({ data }: { data: MatrixData }) {
  const router = useRouter();
  const failed = data.checks.filter((c) => !c.passed);

  // DB-22: every cell opens the beneficiary list for that group.
  const openCell = (row: MatrixRow, column: string) =>
    router.push(`/beneficiaries?group=${encodeURIComponent(row.label)}&outcome=${column}`);

  const sexRows = data.rows.filter((r) => r.group === "sex");
  const overlapRows = data.rows.filter((r) => r.group === "overlap");
  const ageRows = data.rows.filter((r) => r.group === "age");

  return (
    <Panel>
      <PanelHeader
        title={`Screened population · ${data.scopeLabel}`}
        info={<ChartInfo source="matrix" />}
        helper="Sex rows and age rows each add up to the total · select any cell to open its beneficiary list"
      />
      <PanelBody className="p-0">
        {/* DB-20: a failed reconciliation is surfaced, never hidden behind a number. */}
        {failed.length > 0 && (
          <div className="border-b border-bad/30 bg-bad-bg px-4 py-2 text-[12px] text-bad">
            <b>Data quality:</b> {failed.map((c) => `${c.label} (${c.detail})`).join(" · ")}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-[12.5px]">
            <thead>
              <tr className="border-b border-line text-left text-[11px] text-ink-3">
                <th className="px-4 py-2 font-medium">DEMOGRAPHIC CATEGORY</th>
                {COLUMNS.map((c) => (
                  <th key={c.key} className="px-4 py-2 text-right font-medium">
                    {c.label.toUpperCase()}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <Section title="By sex" />
              {sexRows.map((r) => <Row key={r.label} row={r} onOpen={openCell} />)}
              {overlapRows.map((r) => <Row key={r.label} row={r} onOpen={openCell} />)}
              <Section title="By age band" />
              {ageRows.map((r) => <Row key={r.label} row={r} onOpen={openCell} />)}
              <Row row={data.total} onOpen={openCell} />
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap gap-x-5 gap-y-1 border-t border-line-soft px-4 py-2 text-[11px] text-ink-3">
          {data.checks.map((c) => (
            <span key={c.label} className={c.passed ? "text-ok" : "text-bad"}>
              {c.passed ? "✓" : "✕"} {c.label}
            </span>
          ))}
        </div>
      </PanelBody>
      <PanelFooter sources={["TBMJA_data", "TBMJA_Beneficiary_Profile"]} />
    </Panel>
  );
}
