export interface QueuePerson {
  /** Masked name, e.g. "B•••• T•••••" — never the real name. */
  maskedName: string;
  beneficiaryId: string;
  age: number;
  sex: "M" | "F";
  village: string;
  team: string;
  /** Date the clock started, e.g. "2 Sep". */
  since: string;
  waitingDays: number;
  /** Queue-specific last column: basis of diagnosis, Ni-kshay ID, etc. */
  detail: string;
}

/** Five buckets: 0–3, 4–7, 8–14, 15–30, >30 days. */
export interface AgeingBucket {
  label: string;
  count: number;
}

export interface NeedsActionQueue {
  id: string;
  title: string;
  subtitle: string;
  severity: "bad" | "warn";
  count: number;
  over14Days: number;
  ageing: AgeingBucket[];
  /** Column header for the queue-specific `detail` field. */
  detailHeader: string;
  rows: QueuePerson[];
  sources: string[];
}

export interface SupportingListRow {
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
