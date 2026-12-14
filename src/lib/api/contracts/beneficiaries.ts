export interface BeneficiaryListRow {
  id: string;
  /** Masked by the server; the browser never receives a real name. */
  name: string;
  age: number | null;
  sex: "Male" | "Female" | null;
  village: string;
  /** Null when the API does not send these columns. */
  tu: string | null;
  blockTeam: string | null;
  workupDate: string | null;
  screeningResult: string | null;
  status: string;
}
export interface BeneficiaryChip { id: string; label: string; count: number }
export interface BeneficiaryListData {
  rows: BeneficiaryListRow[];
  /** People matching the current view, across all pages. Null when the API does not say. */
  total: number | null;
  page: number;
  pages: number | null;
  chips: BeneficiaryChip[];
}
/** What the list is asked for, on top of the shared programme filters. */
export interface BeneficiaryListQuery {
  params: Record<string, string>;
  sessionKey: string;
  /** Free-text search (ID, village, TB unit). */
  q: string;
  /** A filter chip id from the API; empty means the default view. */
  view: string | null;
  /** A follow-up list to open (for example `noTx`); empty means everyone. */
  outcome?: string | null;
  /** Zero-based page. */
  page: number;
}
export type BeneficiaryExportQuery = Omit<BeneficiaryListQuery, "page">;
