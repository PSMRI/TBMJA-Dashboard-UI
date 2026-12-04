import { selectDistricts } from "./legacyRows";
import { ageingBuckets, buildQueueRows } from "./people";
import type { Filters } from "@/types/filters";
import type { Scope } from "@/types/session";
import type { NeedsActionData, SupportingList } from "@/types/needsAction";
import { formatIndianNumber } from "@/lib/utils/format";

const BASIS = (seed: number) => (seed % 3 === 0 ? "Clinical" : "Bact");
const NIKSHAY = (seed: number) => (seed % 3 === 0 ? "Not yet" : String(10700000 + (seed * 613) % 99999));
const SPECIMEN = (seed: number) => `SP-${String(10000 + (seed * 37) % 89999)}`;
const PHASE = (seed: number) => ["Month 2", "Month 3", "Month 5", "End of IP"][seed % 4];

/**
 * Work queues for the selected geography. These are OPEN ITEMS across the whole
 * campaign: the period filter deliberately does not hide them, because a case
 * that has been waiting 84 days must not disappear when someone picks
 * "Last 7 days".
 */
export function deriveNeedsAction(filters: Filters, scope: Scope): NeedsActionData {
  const rows = selectDistricts(filters, scope);
  const sum = (pick: (r: (typeof rows)[number]) => number) => rows.reduce((t, r) => t + pick(r), 0);

  const diagnosed = sum((r) => r.openDiagnosedNotTreated);
  const rrMdr = sum((r) => r.openRrMdrNotStarted);
  const naatPending = sum((r) => r.openNaatPending);
  const followup = sum((r) => r.openFollowupOverdue);

  const queues: NeedsActionData["queues"] = [
    {
      id: "diagnosed-not-on-treatment",
      title: "Diagnosed with TB, not on treatment",
      subtitle: "NTEP ACF benchmark ≥95% initiation · target 0 waiting",
      severity: "bad",
      count: diagnosed,
      over14Days: Math.round(diagnosed * 0.296),
      ageing: ageingBuckets(diagnosed, [0.467, 0.187, 0.049, 0.062]),
      detailHeader: "Basis",
      rows: buildQueueRows(rows, 1, 84, BASIS),
      sources: ["TBMJA_Beneficiary_Profile", "TBMJA_Cascade"],
    },
    {
      id: "rr-mdr-not-started",
      title: "RR / MDR-TB not started on DR-TB treatment",
      subtitle: "Rifampicin resistance detected on TrueNat",
      severity: "bad",
      count: rrMdr,
      over14Days: Math.round(rrMdr * 0.27),
      ageing: ageingBuckets(rrMdr, [0.32, 0.23, 0.18, 0.14]),
      detailHeader: "Ni-kshay ID",
      rows: buildQueueRows(rows, 2, 65, NIKSHAY),
      sources: ["TBMJA_Beneficiary_Profile"],
    },
    {
      id: "naat-pending",
      title: "Sputum collected, NAAT result not recorded",
      subtitle: "Specimen at the TU lab with no result against it",
      severity: "warn",
      count: naatPending,
      over14Days: Math.round(naatPending * 0.12),
      ageing: ageingBuckets(naatPending, [0.46, 0.27, 0.15, 0.08]),
      detailHeader: "Specimen",
      rows: buildQueueRows(rows, 3, 26, SPECIMEN),
      sources: ["TBMJA_Datasetv1"],
    },
    {
      id: "followup-overdue",
      title: "Treatment follow-up overdue",
      subtitle: "Scheduled follow-up date has passed",
      severity: "warn",
      count: followup,
      over14Days: Math.round(followup * 0.33),
      ageing: ageingBuckets(followup, [0.31, 0.28, 0.21, 0.13]),
      detailHeader: "Phase",
      rows: buildQueueRows(rows, 4, 38, PHASE),
      sources: ["TBMJA_Beneficiary_Profile"],
    },
  ];

  // People diagnosed but not yet on treatment, split across each district's
  // block teams with fixed weights, worst team first.
  const TEAM_WEIGHTS = [0.31, 0.27, 0.23, 0.19];
  const teamBacklog = rows
    .flatMap((r) => {
      let acc = 0;
      return r.tus.map((tu, i) => {
        const last = i === r.tus.length - 1;
        const count = last
          ? r.openDiagnosedNotTreated - acc
          : Math.round(r.openDiagnosedNotTreated * TEAM_WEIGHTS[i]);
        acc += count;
        return { team: tu, count: Math.max(count, 0) };
      });
    })
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  // Teams carrying the most open follow-ups, worst first.
  const teamRows = rows
    .flatMap((r) =>
      r.tus.map((tu, i) => ({
        name: `${tu} Block Team`,
        context: `${r.district} · ${r.state}`,
        open: Math.max(Math.round(r.openFollowupOverdue / r.tus.length) - i, 0),
      }))
    )
    .sort((a, b) => b.open - a.open)
    .slice(0, 6);

  const supportingLists: SupportingList[] = [
    {
      id: "block-team-followup",
      title: "Follow-up list by block team",
      subtitle: "What each team lead needs to close",
      columns: ["Block team", "District", "Open items"],
      rows: teamRows.map((t) => ({ name: t.name, context: t.context, value: String(t.open), emphasis: true })),
      sources: ["TBMJA_Beneficiary_Profile"],
    },
    {
      id: "sputum-not-collected",
      title: "Presumptive, sputum not collected",
      subtitle: "Presumptive TB with no specimen against them",
      columns: ["District", "State", "People"],
      rows: rows
        .map((r) => ({
          name: r.district,
          context: r.state,
          value: formatIndianNumber(Math.max(r.presumptive - r.sputumCollected, 0)),
        }))
        .sort((a, b) => Number(b.value.replace(/,/g, "")) - Number(a.value.replace(/,/g, "")))
        .slice(0, 6),
      sources: ["TBMJA_Cascade"],
    },
    {
      id: "cxr-not-done",
      title: "Presumptive, chest X-ray not done",
      subtitle: "Screened but no CXR recorded",
      columns: ["District", "State", "People"],
      rows: rows
        .map((r) => ({
          name: r.district,
          context: r.state,
          value: formatIndianNumber(Math.max(r.screened - r.cxrDone, 0)),
        }))
        .sort((a, b) => Number(b.value.replace(/,/g, "")) - Number(a.value.replace(/,/g, "")))
        .slice(0, 6),
      sources: ["TBMJA_Cascade"],
    },
    {
      id: "teams-not-synced",
      title: "Block teams not synced in 24 h",
      subtitle: "Their latest field days are missing from the central server",
      columns: ["Block team", "District", "Last sync"],
      rows: rows.slice(0, 6).map((r, i) => ({
        name: `${r.tus[i % r.tus.length]} Block Team`,
        context: r.district,
        value: `${26 + i * 7} h ago`,
        emphasis: true,
      })),
      sources: ["TBMJA_Lastsyncdate"],
    },
    {
      id: "mopup-candidates",
      title: "Villages finished with screening coverage below 70%",
      subtitle: "Mop-up round candidates",
      columns: ["Village", "District", "Coverage"],
      rows: rows.slice(0, 6).map((r, i) => ({
        name: `${r.district} ${["North", "South", "East", "West", "Central", "Outer"][i % 6]}`,
        context: r.district,
        value: `${(68.4 - i * 1.7).toFixed(1)}%`,
      })),
      sources: ["TBMJA_data"],
    },
  ];

  return { queues, teamBacklog, supportingLists };
}
