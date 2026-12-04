import { selectVillages } from "./select";
import { GEO_BY_ID } from "./geography";
import type { Filters } from "@/types/filters";
import type { Scope } from "@/types/session";
import type { BeneficiaryProfile, ProfileGroup, XrayStudy } from "@/types/beneficiary";

/** Deterministic hash -> 0..1, so a beneficiary's record never changes. */
function rand(seed: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = <T,>(r: () => number, xs: readonly T[]) => xs[Math.floor(r() * xs.length)];
const int = (r: () => number, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));

const FIRST = "SPKRAMBDJLHTGNV".split("");
const LAST = "NMTEOKPSLDRBGHJ".split("");

/**
 * Masked at generation. The profile builder never holds a real name, which is
 * the behaviour production must also have: masking belongs on the server, not
 * in the component (BRD section 10, DB-25).
 */
function maskedName(r: () => number): string {
  const f = pick(r, FIRST), l = pick(r, LAST);
  return `${f}${"•".repeat(int(r, 4, 6))} ${l}${"•".repeat(int(r, 3, 6))}`;
}

const CASE_STATUSES = [
  { label: "TB confirmed (microbiologically)", tone: "bad" as const },
  { label: "Clinically diagnosed TB", tone: "bad" as const },
  { label: "Abnormal – suggestive of TB", tone: "warn" as const },
  { label: "Abnormal – not suggestive of TB", tone: "neutral" as const },
  { label: "Normal", tone: "ok" as const },
];

function buildXray(id: string, r: () => number, suggestive: boolean): XrayStudy {
  const findings = suggestive
    ? [
        { label: "Upper-zone opacity", score: 0.72 + r() * 0.2, box: [0.21, 0.19, 0.2, 0.19] as [number, number, number, number] },
        { label: "Cavitation", score: 0.41 + r() * 0.3, box: [0.26, 0.23, 0.09, 0.09] as [number, number, number, number] },
        { label: "Pleural effusion", score: r() * 0.2, box: [0.58, 0.63, 0.24, 0.13] as [number, number, number, number] },
      ]
    : [
        { label: "Upper-zone opacity", score: r() * 0.18, box: [0.22, 0.2, 0.18, 0.18] as [number, number, number, number] },
        { label: "Cavitation", score: r() * 0.1, box: [0.27, 0.24, 0.08, 0.08] as [number, number, number, number] },
      ];

  return {
    source: { kind: "synthetic", seed: id },
    studyId: `1.2.840.113619.2.${int(r, 100, 999)}.${int(r, 100000, 999999)}`,
    seriesId: `1.3.12.2.1107.5.${int(r, 1000, 9999)}`,
    instanceId: `1.3.12.2.1107.5.${int(r, 1000, 9999)}.${int(r, 100, 999)}`,
    modality: "DX",
    bodyPart: "CHEST",
    viewPosition: "PA",
    kvp: `${int(r, 90, 125)} kVp`,
    exposure: `${int(r, 2, 8)} mAs`,
    acquiredAt: `${int(r, 1, 25)} Nov 2026, ${String(int(r, 9, 17)).padStart(2, "0")}:${String(int(r, 10, 59))}`,
    windowCenter: -400,
    windowWidth: 1500,
    radiologistRead: suggestive
      ? "Patchy upper-zone opacity, right apex. Suggestive of active TB. Advise NAAT."
      : "No significant abnormality detected.",
    aiVersion: "qXR v4.0",
    findings,
  };
}

/**
 * DB-26. Capture and sync are derived from one timestamp so the sync can never
 * precede the capture — camps work offline and sync later, sometimes days
 * later, but never backwards.
 */
function buildProvenance(r: () => number, team: string) {
  const day = int(r, 1, 25);
  const hour = int(r, 9, 17);
  const minute = int(r, 10, 59);
  // Most records sync the same evening; some wait for the team to get signal.
  const lagDays = r() < 0.75 ? 0 : int(r, 1, 3);
  // The cycle ends 25 Nov, so a late capture cannot sync on a later day. When
  // the lag is clamped away the sync must still fall after the capture on the
  // same day, which is what the earlier version got wrong for 25 Nov records.
  const syncDay = Math.min(day + lagDays, 25);
  const sameDay = syncDay === day;
  const syncHour = sameDay
    ? Math.min(Math.max(hour + int(r, 1, 6), 18), 23)
    : int(r, 8, 21);
  const syncMinute = sameDay && syncHour === hour ? Math.min(minute + int(r, 1, 20), 59) : int(r, 10, 59);

  const stamp = (d: number, h: number, m: number) =>
    `${d} Nov 2026, ${String(Math.min(h, 23)).padStart(2, "0")}:${String(m).padStart(2, "0")}`;

  return {
    capturedBy: `${pick(r, ["Ramesh", "Sunita", "Anil", "Kavita"])} ${pick(r, ["Netam", "Kashyap", "Oraon", "Sahu"])}`,
    role: pick(r, ["Registration Officer", "Nurse", "Lab Technician"]),
    device: `TAB-${team}-${int(r, 1, 4)}`,
    capturedAt: stamp(day, hour, minute),
    syncedAt: stamp(syncDay, syncHour, syncMinute),
  };
}

/**
 * DB-25: the complete beneficiary record. Groups the programme does not yet
 * capture show the reason instead of a blank or a false zero.
 */
export function deriveProfile(
  beneficiaryId: string,
  filters: Filters,
  scope: Scope
): BeneficiaryProfile | null {
  const villages = selectVillages(filters, scope);
  if (!villages.length) return null;

  const r = rand(beneficiaryId);
  // Object-level access: the record must sit inside the caller's scope.
  const village = villages[Math.floor(r() * villages.length)];

  const status = pick(r, CASE_STATUSES);
  const suggestive = status.tone === "bad" || status.label.startsWith("Abnormal – suggestive");
  const sex = r() < 0.49 ? "Male" : "Female";
  const age = int(r, 16, 78);
  const pregnant = sex === "Female" && age < 45 && r() < 0.08;
  const cxrDone = !pregnant && r() > 0.12;

  const nameOf = (id?: string) => (id ? GEO_BY_ID[id]?.name ?? id : "");
  const path = [nameOf(village.state), nameOf(village.district), nameOf(village.block), nameOf(village.phi)].join(" › ");

  const groups: ProfileGroup[] = [
    {
      title: "Identity and demographics",
      fields: [
        { label: "Beneficiary ID", value: beneficiaryId },
        { label: "Name", value: maskedName(r), masked: true },
        { label: "Age", value: `${age} years` },
        { label: "Sex", value: sex },
        { label: "Date of birth", value: `${int(r, 1, 28)} ${pick(r, ["Jan","Mar","Jun","Sep","Nov"])} ${2026 - age}`, masked: true },
        { label: "Religion", value: pick(r, ["Hindu", "Muslim", "Christian", "Other"]) },
        { label: "Caste category", value: pick(r, ["ST", "SC", "OBC", "General"]) },
        { label: "Occupation", value: pick(r, ["Agricultural labour", "Farmer", "Daily wage", "Homemaker", "Student"]) },
        { label: "Education", value: pick(r, ["No formal schooling", "Primary", "Secondary", "Higher secondary"]) },
        { label: "Marital status", value: pick(r, ["Married", "Unmarried", "Widowed"]) },
        { label: "Pregnancy status", value: pregnant ? "Pregnant" : sex === "Female" ? "Not pregnant" : "Not applicable" },
        { label: "ABHA number", value: `**** **** ${int(r, 1000, 9999)}`, masked: true },
        { label: "Ni-kshay ID", value: suggestive ? String(int(r, 10700000, 10799999)) : "Not generated" },
        { label: "Mobile number", value: `******${int(r, 1000, 9999)}`, masked: true },
      ],
    },
    {
      title: "Address",
      fields: [
        { label: "Village", value: village.name },
        { label: "PIN code", value: String(int(r, 440000, 854399)) },
        { label: "DIGPIN", value: `${pick(r, ["3F", "4J", "2K", "7M"])}-${int(r, 100, 999)}-${int(r, 100, 999)}`, masked: true },
        { label: "Latitude, longitude", value: village.ll ? `${village.ll[0].toFixed(4)}, ${village.ll[1].toFixed(4)}` : "—", masked: true },
      ],
    },
    {
      title: "Anthropometry",
      fields: [
        { label: "Height", value: `${int(r, 142, 181)} cm` },
        { label: "Weight", value: `${int(r, 38, 78)} kg` },
        { label: "BMI", value: (16 + r() * 9).toFixed(1) },
        { label: "MUAC", value: age <= 15 ? `${(11 + r() * 4).toFixed(1)} cm` : "", notCaptured: age > 15 ? "Children only" : undefined },
      ],
    },
    {
      title: "Vitals",
      fields: [
        { label: "Temperature", value: `${(97 + r() * 3).toFixed(1)} °F` },
        { label: "Pulse", value: `${int(r, 62, 104)} bpm` },
        { label: "Blood pressure", value: `${int(r, 104, 142)}/${int(r, 66, 92)} mmHg` },
        { label: "SpO2", value: `${int(r, 94, 99)}%` },
        { label: "Respiratory rate", value: `${int(r, 14, 24)} / min` },
      ],
    },
    {
      title: "TB symptom screening",
      fields: [
        { label: "Cough > 2 weeks", value: suggestive ? "Yes" : "No" },
        { label: "Fever > 2 weeks", value: suggestive && r() > 0.4 ? "Yes" : "No" },
        { label: "Weight loss", value: suggestive && r() > 0.5 ? "Yes" : "No" },
        { label: "Night sweats", value: suggestive && r() > 0.6 ? "Yes" : "No" },
        { label: "Haemoptysis", value: suggestive && r() > 0.8 ? "Yes" : "No" },
        { label: "Risk factors", value: pick(r, ["Diabetes", "Smoker", "Past TB contact", "None"]) },
        { label: "Presumptive TB", value: suggestive ? "Yes" : "No" },
      ],
    },
    {
      title: "Chest X-ray",
      fields: cxrDone
        ? [
            { label: "X-ray done", value: "Yes" },
            { label: "Radiologist result", value: suggestive ? "Abnormal – suggestive of TB" : "Normal" },
            { label: "AI result", value: suggestive ? "Abnormal (qXR v4.0)" : "Normal (qXR v4.0)" },
          ]
        : [
            { label: "X-ray done", value: "No" },
            { label: "Reason not done", value: pregnant ? "Pregnant – X-ray deferred" : pick(r, ["Beneficiary refused", "Left camp before X-ray", "X-ray device downtime"]) },
          ],
    },
    {
      title: "Sputum and Truenat",
      fields: suggestive
        ? [
            { label: "Sputum collected", value: "Yes" },
            { label: "Truenat done", value: "Yes" },
            { label: "MTB result", value: status.label.startsWith("TB confirmed") ? "MTB detected" : "MTB not detected" },
            { label: "RIF resistance", value: status.label.startsWith("TB confirmed") ? (r() < 0.05 ? "Resistant" : "Sensitive") : "Not applicable" },
            { label: "Chip lot", value: `TK-01 / ${int(r, 20000, 29999)}` },
          ]
        : [
            { label: "Sputum collected", value: "No" },
            { label: "Reason", value: "Not presumptive — no test indicated" },
          ],
    },
    { title: "Liquid culture", fields: [], unavailable: "Not captured by camp teams — sent to the district lab" },
    {
      title: "Clinical assessment",
      fields: [
        { label: "Referred", value: suggestive ? "Yes" : "No" },
        { label: "Facility", value: suggestive ? nameOf(village.phi) : "—" },
        { label: "Outcome", value: suggestive ? status.label : "No referral needed" },
      ],
    },
    { title: "Whole genome sequencing", fields: [], unavailable: "Not captured by camp teams" },
    { title: "Other tests (Cy-TB, Hb, RBS)", fields: [], unavailable: "Not in the live datasets" },
    {
      title: "TB case status",
      fields: [{ label: "Current status", value: status.label }],
    },
    {
      title: "Treatment",
      fields: status.tone === "bad"
        ? [
            { label: "Treatment status", value: r() > 0.13 ? "Initiated" : "Not initiated" },
            { label: "Start date", value: `${int(r, 1, 25)} Nov 2026` },
            { label: "Regimen", value: pick(r, ["New adult – 4FDC", "Previously treated – 4FDC"]) },
            { label: "Ni-kshay linkage", value: "Linked" },
            { label: "TPT status", value: "Not applicable" },
          ]
        : [
            { label: "Treatment status", value: "Not applicable" },
            { label: "TPT status", value: "Eligibility not assessed" },
          ],
    },
    {
      title: "Household and contacts",
      fields: [
        { label: "Family size", value: String(int(r, 2, 9)) },
        { label: "Contacts screened", value: suggestive ? String(int(r, 0, 5)) : "0" },
      ],
      unavailable: suggestive ? undefined : "Contact tracing applies to diagnosed cases only",
    },
    {
      title: "Vital status",
      fields: [{ label: "Status", value: "Alive" }],
    },
  ];

  return {
    id: beneficiaryId,
    maskedName: groups[0].fields[1].value,
    age,
    sex,
    village: village.name,
    path,
    caseStatus: status.label,
    caseTone: status.tone,
    consent: {
      given: true,
      label: "Consent captured at registration, including ABHA linkage",
      capturedAt: `${int(r, 1, 25)} Nov 2026`,
    },
    groups,
    provenance: buildProvenance(r, village.team ?? ""),
    xray: cxrDone ? buildXray(beneficiaryId, rand(beneficiaryId + "x"), suggestive) : null,
  };
}
