import type { BeneficiaryProfileData, ProfileContact, ProfilePair } from "../contracts/beneficiaryProfile";
import { identifier, optionalText, record } from "./validation";

/** A section is a list of [label, value] rows. Anything malformed is skipped so one bad row cannot hide the record. */
const pairs = (value: unknown): ProfilePair[] => !Array.isArray(value) ? [] : value.flatMap((entry): ProfilePair[] =>
  Array.isArray(entry) && typeof entry[0] === "string" ? [[entry[0], entry[1] == null ? "" : String(entry[1])]] : []);

/** Sections such as chest X-ray and sputum keep their rows under `facts`. */
const facts = (value: unknown): ProfilePair[] =>
  value && typeof value === "object" && !Array.isArray(value) ? pairs((value as Record<string, unknown>).facts) : [];

export function parseBeneficiaryProfile(raw: unknown): BeneficiaryProfileData {
  const data = record(raw, "beneficiary profile");
  const id = identifier(data.id, "beneficiary.id");
  if (!id) throw new Error("Invalid API response: beneficiary profile needs an ID.");
  const contacts = (Array.isArray(data.household) ? data.household : []).flatMap((value): ProfileContact[] => {
    const row = value && typeof value === "object" ? value as Record<string, unknown> : {};
    const contactId = identifier(row.id, "contact.id");
    return contactId ? [{
      id: contactId, name: optionalText(row.name) ?? "—", relation: optionalText(row.rel) ?? "—",
      ageSex: optionalText(row.age) ?? "—", screened: optionalText(row.screened) ?? "—",
    }] : [];
  });
  const wgs = data.wgs == null ? null : Array.isArray(data.wgs) ? pairs(data.wgs) : facts(data.wgs);
  return {
    id, name: optionalText(data.name) ?? "—", sub: optionalText(data.sub) ?? "", status: optionalText(data.status) ?? "—",
    identity: pairs(data.identity), vitals: pairs(data.vitals), symptoms: pairs(data.symptoms), risks: pairs(data.risks),
    cxr: facts(data.cxr), sputum: facts(data.sputum), culture: facts(data.culture), clinical: pairs(data.clinical),
    wgs: wgs && wgs.length ? wgs : null, other: pairs(data.other), treatment: pairs(data.treatment),
    householdInfo: pairs(data.householdInfo), contacts, vital: pairs(data.vital), audit: pairs(data.audit),
  };
}
