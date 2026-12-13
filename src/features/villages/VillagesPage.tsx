"use client";

import { useState } from "react";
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

export function VillagesPage() {
  const dispatch = useAppDispatch();
  const { data, status, filters, partialError } = useProgrammeCamps();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("screened");
  const [asc, setAsc] = useState(false);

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
          action={<button className="ml-3 font-medium text-primary hover:underline">Download CSV</button>}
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
                {rows.map((row) => (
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
        </PanelBody>
        <PanelFooter sources={["TBMJA_data"]} />
      </Panel>

      <p className="text-[11px] text-ink-3">
        Select a village to open its camp summary. Sorting and search run on the loaded page here;
        with live data both move to the server, along with paging.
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
