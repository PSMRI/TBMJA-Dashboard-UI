"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { clsx } from "clsx";
import { useAppDispatch, useAppSelector } from "@/lib/hooks/redux";
import { loadBeneficiaries } from "@/store/slices/beneficiariesSlice";
import { Panel, PanelHeader, PanelBody, PanelFooter } from "@/components/ui/Panel";
import { Input } from "@/components/ui/Input";
import { formatIndianNumber } from "@/lib/utils/format";
import type { BeneficiaryRow } from "@/types/beneficiaries";

const TONE: Record<BeneficiaryRow["statusTone"], string> = {
  neutral: "bg-base text-ink-2",
  warn: "bg-warn-bg text-[#9a6210]",
  bad: "bg-bad-bg text-bad",
  ok: "bg-ok-bg text-ok",
};

export function BeneficiariesPage() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const { data, status } = useAppSelector((s) => s.beneficiaries);
  const filters = useAppSelector((s) => s.filters);
  const session = useAppSelector((s) => s.auth.session);
  const [activeChip, setActiveChip] = useState("all");
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!session) return;
    dispatch(loadBeneficiaries({ filters, scope: session.scope }));
  }, [dispatch, filters, session]);

  if (status === "failed") {
    return <div className="flex h-64 items-center justify-center text-sm text-bad">Could not load beneficiaries.</div>;
  }
  if (!data) {
    return <div className="flex h-64 items-center justify-center text-sm text-ink-3">Loading beneficiaries…</div>;
  }

  const term = query.trim().toLowerCase();
  const rows = term
    ? data.rows.filter(
        (r) =>
          r.beneficiaryId.includes(term) ||
          r.village.toLowerCase().includes(term) ||
          r.tu.toLowerCase().includes(term)
      )
    : data.rows;

  return (
    <div className="space-y-4">
      <Panel>
        <PanelHeader
          title="Beneficiaries referred for TB work-up"
          helper={`${formatIndianNumber(data.total)} people`}
          action={<button className="ml-3 font-medium text-primary hover:underline">Download CSV</button>}
        />

        <div className="border-b border-line-soft px-4 py-3">
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by beneficiary ID, village or TB unit"
            className="max-w-md"
          />
          <p className="mt-1.5 text-[11px] text-ink-3">
            Names are masked for every dashboard user, on screen and in exports.
          </p>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {data.chips.map((chip) => (
              <button
                key={chip.id}
                onClick={() => setActiveChip(chip.id)}
                className={clsx(
                  "rounded-full border px-2.5 py-1 text-[11.5px] transition-colors",
                  activeChip === chip.id
                    ? "border-primary bg-primary text-white"
                    : "border-line bg-panel text-ink-2 hover:border-primary/50"
                )}
              >
                {chip.label}
                <span className={clsx("ml-1.5 tnum", activeChip === chip.id ? "text-white/80" : "text-ink-3")}>
                  {formatIndianNumber(chip.count)}
                </span>
              </button>
            ))}
          </div>
        </div>

        <PanelBody className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-[12.5px]">
              <thead>
                <tr className="border-b border-line text-left text-[11px] text-ink-3">
                  <th className="px-4 py-2 font-medium">Beneficiary</th>
                  <th className="px-4 py-2 font-medium">Age / sex</th>
                  <th className="px-4 py-2 font-medium">Village · TB unit</th>
                  <th className="px-4 py-2 font-medium">Block team</th>
                  <th className="px-4 py-2 font-medium">Work-up date</th>
                  <th className="px-4 py-2 font-medium">Screening result</th>
                  <th className="px-4 py-2 font-medium">Status</th>
                  <th className="px-4 py-2" />
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.beneficiaryId} className="border-b border-line-soft last:border-0 hover:bg-base">
                    <td className="px-4 py-2">
                      <div className="font-medium">{row.maskedName}</div>
                      <div className="font-mono text-[11px] text-ink-3">{row.beneficiaryId}</div>
                    </td>
                    <td className="px-4 py-2 whitespace-nowrap">{row.age} · {row.sex}</td>
                    <td className="px-4 py-2">
                      <div>{row.village}</div>
                      <div className="text-[11px] text-ink-3">{row.tu}</div>
                    </td>
                    <td className="px-4 py-2 whitespace-nowrap">{row.blockTeam}</td>
                    <td className="px-4 py-2 whitespace-nowrap">{row.workupDate}</td>
                    <td className="px-4 py-2 whitespace-nowrap">{row.screeningResult}</td>
                    <td className="px-4 py-2">
                      <span className={clsx("inline-block rounded-md px-2 py-0.5 text-[11px] font-medium", TONE[row.statusTone])}>
                        {row.status}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-right">
                      <button
                        onClick={() => router.push(`/beneficiaries/${row.beneficiaryId}`)}
                        className="text-[11.5px] font-medium text-primary hover:underline"
                      >
                        Profile →
                      </button>
                    </td>
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-ink-3">
                      No beneficiaries match “{query}”.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </PanelBody>
        <PanelFooter sources={["TBMJA_Beneficiary_Profile"]} />
      </Panel>

      <p className="text-[11px] text-ink-3">
        The full profile screen (identity, vitals, symptoms, X-ray viewer with AI scores, Truenat,
        treatment and contacts) is a later phase — the brief covers it under DB-25.
      </p>
    </div>
  );
}
