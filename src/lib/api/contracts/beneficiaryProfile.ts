/** The API sends a record as labelled rows: [label, value]. The server has already masked identifiers. */
export type ProfilePair = [label: string, value: string];

export interface ProfileContact { id: string; name: string; relation: string; ageSex: string; screened: string }

export interface BeneficiaryProfileData {
  id: string;
  /** Masked by the server. */
  name: string;
  /** "45470 · Addam": the ID and the village. */
  sub: string;
  status: string;
  identity: ProfilePair[];
  vitals: ProfilePair[];
  symptoms: ProfilePair[];
  risks: ProfilePair[];
  cxr: ProfilePair[];
  sputum: ProfilePair[];
  culture: ProfilePair[];
  clinical: ProfilePair[];
  /** Null when the API has nothing for it. */
  wgs: ProfilePair[] | null;
  other: ProfilePair[];
  treatment: ProfilePair[];
  householdInfo: ProfilePair[];
  contacts: ProfileContact[];
  vital: ProfilePair[];
  audit: ProfilePair[];
  /** The chest X-ray file to open; null when the API sends none. The link is short-lived, so it is fetched with each record. */
  xray: { url: string; kind: "dicom" | "image" } | null;
}
