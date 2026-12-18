"use client";

import { useState } from "react";
import { Pager } from "@/components/ui/Pager";
import { pageCount, usePageState } from "@/lib/hooks/usePageState";
import { clsx } from "clsx";
import { useAppDispatch } from "@/lib/hooks/redux";
import { useProgrammeCamps } from "./useProgrammeCamps";
import { setVillage } from "@/store/slices/filtersSlice";
import { Panel, PanelHeader, PanelBody, PanelFooter } from "@/components/ui/Panel";
import { ChartInfo } from "@/components/ui/ChartInfo";
import { Input } from "@/components/ui/Input";
import { CampSummary, StatusPill } from "./CampSummary";
import { formatIndianNumber, formatPercent } from "@/lib/utils/format";
import { ALL_VILLAGES } from "@/types/filters";
import type { VillageListRow } from "@/types/villages";

type SortKey = "name" | "status" | "screened" | "coverage";

/** Rows drawn at a time. Search and sorting still cover every loaded village, so a page is a slice of that result. */
export const PAGE_SIZE = 25;

export function VillagesPage() {
  const dispatch = useAppDispatch();
  const { data, status, filters, partialError, exportCsv, exporting, exportError } = useProgrammeCamps();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("screened");
  const [asc, setAsc] = useState(false);
  const { page: requestedPage, setPage } = usePageState(JSON.stringify([query.trim().toLowerCase(), sort, asc, data?.scopeLabel, data?.rows.length]));

  if (status === "failed") {
    return <div className="flex h-64 items-center justify-center text-sm text-bad">Could not load villages.</div>;
  }
  if (!data) {
    return <div className="flex h-64 items-center justify-center text-sm text-ink-3">Loading villages…</div>;
  }

  const term = query.trim().toLowerCase();
  const rows = data.rows
    .filter((r) => !term || r.name.toLowerCase().includes(term) || r.phi.toLowerCase().includes(term))
    .sort((a, b) => {
      const dir = asc ? 1 : -1;
      if (sort === "name") return a.name.localeCompare(b.name) * dir;
      if (sort === "status") return a.status.localeCompare(b.status) * dir;
      if (sort === "coverage") return ((a.coverage ?? -1) - (b.coverage ?? -1)) * dir;
      return ((a.screened ?? -1) - (b.screened ?? -1)) * dir;
    });

  const pages = pageCount(rows.length, PAGE_SIZE);
  const page = Math.min(requestedPage, pages - 1);
  const shown = rows.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  const toggleSort = (key: SortKey) => {
    if (key === sort) setAsc((v) => !v);
    else { setSort(key); setAsc(false); }
  };

  return (
    <div className="space-y-4" title={partialError ?? undefined}>
      {/* DB-11 to DB-18 — shown once the drill reaches a single village. */}
      {data.summary && <CampSummary summary={data.summary} />}

      <Panel>
        <PanelHeader
          title={`Villages · ${data.scopeLabel}`}
          info={<ChartInfo source="camps" />}
          helper={`${formatIndianNumber(data.totals.villages)} ${data.totals.villages === 1 ? "village" : "villages"} · ${formatIndianNumber(data.totals.screened)} screened · ${formatPercent(data.totals.coverage)} coverage`}
          action={
            <>
              {exportError && <span className="ml-3 text-[11px] text-bad">{exportError}</span>}
              <button
                onClick={exportCsv ? () => void exportCsv().catch(() => undefined) : undefined}
                disabled={exporting}
                className="ml-3 font-medium text-primary hover:underline"
              >{exporting ? "Preparing…" : "Download CSV"}</button>
            </>
          }
        />

        <div className="border-b border-line-soft px-4 py-3">
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search village or PHI"
            className="max-w-sm"
          />
        </div>

        <PanelBody className="p-0">
          <div className="max-h-[560px] overflow-auto">
            <table className="w-full min-w-[920px] text-[12.5px]">
              <thead className="sticky top-0 bg-panel">
                <tr className="border-b border-line">
                  <Th k="name" label="VILLAGE" sort={sort} asc={asc} onSort={toggleSort} />
                  <th className="px-4 py-2 text-left text-[11px] font-medium text-ink-3">PHI · TB UNIT</th>
                  <th className="px-4 py-2 text-left text-[11px] font-medium text-ink-3">CAMP TEAM</th>
                  <Th k="status" label="STATUS" sort={sort} asc={asc} onSort={toggleSort} />
                  <th className="px-4 py-2 text-left text-[11px] font-medium text-ink-3">CAMP DATES</th>
                  <Th k="screened" label="SCREENED" align="right" sort={sort} asc={asc} onSort={toggleSort} />
                  <Th k="coverage" label="COVERAGE" align="right" sort={sort} asc={asc} onSort={toggleSort} />
                  <th className="px-4 py-2 text-left text-[11px] font-medium text-ink-3">MOP-UP</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((row) => (
                  <Row
                    key={row.id}
                    row={row}
                    selected={filters.village === row.id}
                    onSelect={() =>
                      dispatch(setVillage(filters.village === row.id ? ALL_VILLAGES : row.id))
                    }
                  />
                ))}
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center text-ink-3">
                      No villages match “{query}”.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <Pager page={page} pages={pages} total={rows.length} pageSize={PAGE_SIZE} noun={term ? "matching villages" : "villages"} onPage={setPage} />
        </PanelBody>
        <PanelFooter sources={["TBMJA_data"]} />
      </Panel>

      <p className="text-[11px] text-ink-3">
        Select a village to open its camp summary. Search, sorting and paging cover the villages loaded for the
        current filters.
      </p>
    </div>
  );
}

function Th({ k, label, align = "left", sort, asc, onSort }: {
  k: SortKey; label: string; align?: "left" | "right"; sort: SortKey; asc: boolean; onSort: (key: SortKey) => void;
}) {
  return (
    <th
      onClick={() => onSort(k)}
      className={clsx(
        "cursor-pointer select-none px-4 py-2 text-[11px] font-medium text-ink-3 hover:text-primary",
        align === "right" ? "text-right" : "text-left"
      )}
    >
      {label}{sort === k && (asc ? " ↑" : " ↓")}
    </th>
  );
}

function Row({
  row, selected, onSelect,
}: {
  row: VillageListRow;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <tr
      onClick={onSelect}
      className={clsx(
        "cursor-pointer border-b border-line-soft last:border-0",
        selected ? "bg-primary/5" : "hover:bg-base"
      )}
    >
      <td className="px-4 py-2 font-medium text-primary">{row.name}</td>
      <td className="px-4 py-2">
        <div>{row.phi}</div>
        <div className="text-[11px] text-ink-3">{row.block}</div>
      </td>
      <td className="px-4 py-2 whitespace-nowrap text-ink-2">{row.team}</td>
      <td className="px-4 py-2"><StatusPill status={row.status} /></td>
      <td className="px-4 py-2 whitespace-nowrap text-ink-2">
        {row.campStart ? `${row.campStart}${row.campEnd ? ` – ${row.campEnd}` : " – ongoing"}` : "—"}
      </td>
      <td className="px-4 py-2 text-right tnum">{formatIndianNumber(row.screened)}</td>
      <td className="px-4 py-2 text-right tnum">
        {row.coverage !== null && row.coverage > 0 ? formatPercent(row.coverage) : "—"}
      </td>
      <td className="px-4 py-2">
        {row.mopUpRequired
          ? <span className="rounded-md bg-warn-bg px-1.5 py-0.5 text-[11px] font-medium text-[#9a6210]">Due</span>
          : <span className="text-[11px] text-ink-3">—</span>}
      </td>
    </tr>
  );
}
