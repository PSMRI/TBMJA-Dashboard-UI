/** One labelled value inside a profile group. */
export interface ProfileField {
  label: string;
  value: string;
  /** Shown instead of a value when the programme does not capture this yet. */
  notCaptured?: string;
  /** True when the value is masked for every dashboard user (DB-25). */
  masked?: boolean;
}

export interface ProfileGroup {
  title: string;
  fields: ProfileField[];
  /** Set when the whole group has no data, with the reason why. */
  unavailable?: string;
}

/** DB-26: who captured the record, on what, when, and when it synced. */
export interface Provenance {
  capturedBy: string;
  role: string;
  device: string;
  capturedAt: string;
  syncedAt: string;
}

export interface XrayFinding {
  label: string;
  score: number;
  /** Normalised 0-1 box over the image: [x, y, width, height]. */
  box?: [number, number, number, number];
}

export interface XrayStudy {
  /** How the pixel data is obtained — the single integration seam. */
  source: { kind: "synthetic"; seed: string } | { kind: "dicom"; url: string } | { kind: "image"; url: string };
  studyId: string;
  seriesId: string;
  instanceId: string;
  modality: string;
  bodyPart: string;
  viewPosition: string;
  kvp: string;
  exposure: string;
  acquiredAt: string;
  /** DICOM window defaults — real presets, not CSS brightness. */
  windowCenter: number;
  windowWidth: number;
  radiologistRead: string;
  aiVersion: string;
  findings: XrayFinding[];
  /** The annotated heat-map picture, when the record has one. */
  heatmapUrl?: string | null;
  /** The AI's one-line summary of the X-ray. */
  aiSummary?: string;
}

export interface BeneficiaryProfile {
  id: string;
  maskedName: string;
  /** Null when the API does not send it, shown as "—". */
  age: number | null;
  sex: string;
  village: string;
  path: string;
  caseStatus: string;
  caseTone: "ok" | "warn" | "bad" | "neutral";
  /** Null when the programme sends no consent record, so none is shown. */
  consent: { given: boolean; label: string; capturedAt: string } | null;
  groups: ProfileGroup[];
  provenance: Provenance;
  xray: XrayStudy | null;
}
