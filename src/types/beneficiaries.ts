export interface FilterChip {
  id: string;
  label: string;
  count: number;
}

export interface BeneficiaryRow {
  beneficiaryId: string;
  /** Masked for every dashboard user, in the UI and in exports (BRD DB-25). */
  maskedName: string;
  /** Null when the API does not send it, shown as "—". */
  age: number | null;
  sex: "Male" | "Female" | null;
  village: string;
  tu: string;
  blockTeam: string;
  workupDate: string;
  screeningResult: string;
  status: string;
  statusTone: "neutral" | "warn" | "bad" | "ok";
}

export interface BeneficiariesData {
  total: number;
  chips: FilterChip[];
  rows: BeneficiaryRow[];
}
