import type { BeneficiaryProfileData, ProfilePair } from "@/lib/api/contracts/beneficiaryProfile";
import { statusTone } from "@/lib/programme/statusTone";
import type { BeneficiaryProfile, ProfileField, ProfileGroup, XrayStudy } from "@/types/beneficiary";

const MISSING = "—";
const ADDRESS = ["Address", "PIN code", "DIGIPIN", "GPS location"];
const BODY = ["Height", "Weight", "BMI", "MUAC"];

const find = (rows: ProfilePair[], label: string) => rows.find(([name]) => name === label)?.[1] || MISSING;
const only = (rows: ProfilePair[], labels: string[]) => rows.filter(([name]) => labels.includes(name));
const except = (rows: ProfilePair[], labels: string[]) => rows.filter(([name]) => !labels.includes(name));
/** The server masks names and phone numbers; the badge shows only where the value itself is masked. */
const isMasked = (value: string) => /•|\*|X{3,}/.test(value);

const field = ([label, value]: ProfilePair): ProfileField => ({ label, value, masked: isMasked(value) || undefined });
const group = (title: string, rows: ProfilePair[]): ProfileGroup =>
  rows.length ? { title, fields: rows.map(field) } : { title, fields: [], unavailable: "Not available" };

/** A record's X-ray: the API sends only the file link, so every detail it does not send reads "—". */
const xrayStudy = (file: NonNullable<BeneficiaryProfileData["xray"]>, p: BeneficiaryProfileData): XrayStudy => ({
  source: { kind: file.kind, url: file.url }, heatmapUrl: file.heatmapUrl, aiSummary: p.ai?.summary ?? undefined, studyId: MISSING, seriesId: MISSING, instanceId: MISSING, modality: MISSING, bodyPart: "Chest",
  viewPosition: MISSING, kvp: MISSING, exposure: MISSING, acquiredAt: find(p.cxr, "Visit date"), windowCenter: 0, windowWidth: 0,
  radiologistRead: find(p.cxr, "Chest X-ray result"), aiVersion: p.ai?.provider ?? MISSING,
  findings: (p.ai?.findings ?? []).map(({ label, score }) => ({ label, score })),
});

/**
 * The API record as the original Profile screen shows it. The API's own rows fill each panel, in the original
 * order; nothing is invented. The X-ray appears when the API sends its link; consent is not in the API yet, so it is left out.
 */
export function profileModel(p: BeneficiaryProfileData): BeneficiaryProfile {
  const ageSex = /^(\d+)\s*yrs?\s*·\s*(.+)$/.exec(find(p.identity, "Age / sex"));
  const address = find(p.identity, "Address");
  const contacts: ProfilePair[] = p.contacts.map((c) => [`${c.name} · ${c.relation}`, `${c.ageSex} · screened: ${c.screened}`]);
  return {
    id: p.id, maskedName: p.name, age: ageSex ? Number(ageSex[1]) : null, sex: ageSex?.[2] ?? MISSING,
    village: p.sub.split("·").slice(1).join("·").trim() || MISSING,
    // The API gives the address village-first; the original shows it state-first.
    path: address === MISSING ? "" : address.split(",").map((part) => part.trim()).filter(Boolean).reverse().join(" › "),
    caseStatus: p.status, caseTone: statusTone(p.status),
    consent: null,
    groups: [
      group("Identity and demographics", except(p.identity, ADDRESS)),
      group("Address", only(p.identity, ADDRESS)),
      group("Anthropometry", only(p.vitals, BODY)),
      group("Vitals", except(p.vitals, BODY)),
      group("TB symptom screening", [...p.symptoms, ...p.risks]),
      group("Chest X-ray", p.cxr),
      group("Sputum and Truenat", p.sputum),
      group("Liquid culture", p.culture),
      group("Clinical assessment", p.clinical),
      group("Whole genome sequencing", p.wgs ?? []),
      group("Other tests (Cy-TB, Hb, RBS)", p.other),
      group("TB case status", [["Current status", p.status], ...p.vital]),
      group("Treatment", p.treatment),
      group("Household and contacts", [...p.householdInfo, ...contacts]),
    ],
    provenance: {
      capturedBy: find(p.audit, "Captured by"), role: find(p.audit, "Captured by role"),
      device: [find(p.audit, "Device (van laptop serial)"), find(p.audit, "Van ID") === MISSING ? "" : `Van ${find(p.audit, "Van ID")}`].filter((x) => x && x !== MISSING).join(" · ") || MISSING,
      capturedAt: find(p.audit, "Captured at"), syncedAt: find(p.audit, "Synced to central"),
    },
    xray: p.xray ? xrayStudy(p.xray, p) : null,
  };
}
