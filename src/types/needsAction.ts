export interface QueuePerson {
  /** Masked name, e.g. "B•••• T•••••" — never the real name. */
  maskedName: string;
  beneficiaryId: string;
  age: number | null;
  sex: "M" | "F" | null;
  village: string;
  team: string;
  /** Date the clock started, e.g. "2 Sep". */
  since: string;
  waitingDays: number;
  /** Queue-specific last column: basis of diagnosis, Ni-kshay ID, etc. */
  detail: string;
}

/** One waiting-time band: five in the original design, or the API's own bands (for example 0–7, 8–14, 15–30, 31+). */
export interface AgeingBucket {
  label: string;
  count: number;
}

export interface NeedsActionQueue {
  id: string;
  /** The API list behind this queue; names its explanation. Absent when the API names none. */
  key?: string;
  title: string;
  subtitle: string;
  severity: "bad" | "warn";
  /** Null when the API sends no list for this queue. */
  count: number | null;
  /** Null when the API does not say how many have waited over 14 days. */
  over14Days: number | null;
  /** Empty when the API sends no waiting-time bands. */
  ageing: AgeingBucket[];
  /** Column header for the queue-specific `detail` field. */
  detailHeader: string;
  rows: QueuePerson[];
  sources: string[];
  /** The API's own definition of the list, shown on hover. */
  rule?: string;
  /** Why there are no rows, shown in their place. Absent when the API names none. */
  unavailable?: string;
  /** The Beneficiaries list that opens these people. Absent when the API names none. */
  href?: string;
  /** The data has no way to produce this queue, so it never has a count and must not hold the tab badge back. */
  untracked?: boolean;
}

export interface SupportingListRow {
  /** Unique within the list when names can repeat (villages); the name is used when absent. */
  key?: string;
  name: string;
  context: string;
  value: string;
  emphasis?: boolean;
}

export interface SupportingList {
  id: string;
  title: string;
  subtitle: string;
  columns: [string, string, string];
  rows: SupportingListRow[];
  sources: string[];
  /** Which part of the API's explanation describes this panel. Absent when it has none. */
  explainScope?: string;
  /** Why there are no rows, shown in their place. Absent when the API names none. */
  unavailable?: string;
}

export interface TeamBacklogRow {
  team: string;
  count: number;
}

export interface NeedsActionData {
  queues: NeedsActionQueue[];
  /** Top 10 block teams by people diagnosed but not yet on treatment. */
  teamBacklog: TeamBacklogRow[];
  supportingLists: SupportingList[];
}
