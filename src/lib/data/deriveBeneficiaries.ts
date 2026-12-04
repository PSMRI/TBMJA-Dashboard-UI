import { selectDistricts } from "./legacyRows";
import type { Filters } from "@/types/filters";
import type { Scope } from "@/types/session";
import type { BeneficiariesData, BeneficiaryRow } from "@/types/beneficiaries";

const FIRST = "SPKRAMBDJLHTGNV".split("");
const LAST = "NMTEOKPSLDRBGHJ".split("");
const VILLAGES = [
  "Penpur", "Belgaon", "Tiktola", "Saldih", "Kespur", "Belpadar", "Gudpada",
  "Laknar", "Korpal", "Kanguda", "Bastanar", "Chintalnar", "Dhanora", "Marjum",
];

/** Masked at generation: there is no real name in this file to leak. */
function maskedName(seed: number): string {
  const f = FIRST[seed % FIRST.length];
  const l = LAST[(seed * 5) % LAST.length];
  return `${f}${"•".repeat(5 + (seed % 3))} ${l}${"•".repeat(3 + ((seed * 2) % 4))}`;
}

const RESULTS = ["Symptomatic", "CXR abnormality", "Symptomatic", "CXR abnormality only"];

const STATUSES: { label: string; tone: BeneficiaryRow["statusTone"] }[] = [
  { label: "TB not detected", tone: "neutral" },
  { label: "Sputum not collected", tone: "warn" },
  { label: "NAAT result pending", tone: "warn" },
  { label: "Diagnosed, not on treatment", tone: "bad" },
  { label: "On treatment", tone: "ok" },
  { label: "Follow-up overdue", tone: "warn" },
];

export function deriveBeneficiaries(filters: Filters, scope: Scope): BeneficiariesData {
  const districts = selectDistricts(filters, scope);
  const sum = (pick: (r: (typeof districts)[number]) => number) =>
    districts.reduce((t, r) => t + pick(r), 0);

  const presumptive = sum((r) => r.presumptive);
  const detected = sum((r) => r.dsConfirmed + r.drTb + r.clinical);

  const chips = [
    { id: "all", label: "Everyone referred for work-up", count: presumptive },
    { id: "tb-detected", label: "TB detected", count: detected },
    { id: "diagnosed-not-treated", label: "Diagnosed, not on treatment", count: sum((r) => r.openDiagnosedNotTreated) },
    { id: "dr-tb", label: "DR-TB not on DR treatment", count: sum((r) => r.openRrMdrNotStarted) },
    { id: "naat-pending", label: "NAAT result pending", count: sum((r) => r.openNaatPending) },
    { id: "sputum-not-collected", label: "Sputum not collected", count: Math.max(presumptive - sum((r) => r.sputumCollected), 0) },
    { id: "followup-overdue", label: "Follow-up overdue", count: sum((r) => r.openFollowupOverdue) },
    {
      id: "any-open",
      label: "Any open item",
      count:
        sum((r) => r.openDiagnosedNotTreated) +
        sum((r) => r.openNaatPending) +
        sum((r) => r.openFollowupOverdue),
    },
  ];

  // A deterministic page of the list: two people per TB unit, newest first.
  const rows: BeneficiaryRow[] = [];
  districts.forEach((district, di) => {
    district.tus.forEach((tu, ti) => {
      for (let k = 0; k < 2; k++) {
        const seed = di * 37 + ti * 11 + k * 3;
        const daysAgo = (di + ti + k) % 14;
        rows.push({
          beneficiaryId: String(281220000 + seed * 877),
          maskedName: maskedName(seed),
          age: 16 + (seed * 17) % 62,
          sex: seed % 2 === 0 ? "Male" : "Female",
          village: VILLAGES[seed % VILLAGES.length],
          tu: `${tu} TU`,
          blockTeam: `${tu} Block Team`,
          workupDate: `${25 - daysAgo} Nov`,
          screeningResult: RESULTS[seed % RESULTS.length],
          status: STATUSES[seed % STATUSES.length].label,
          statusTone: STATUSES[seed % STATUSES.length].tone,
        });
      }
    });
  });

  return {
    total: presumptive,
    chips,
    rows: rows.slice(0, 25),
  };
}
