import type { SelectedGeography } from "@/types/filters";

export interface Camp {
  id: string;
  startDate: string | null;
  endDate: string | null;
  days: number | null;
  /** People recorded for a camp are not a screened-population count. */
  people: number;
  status: string;
  statusLabel: string;
  selection: SelectedGeography;
  names: Partial<SelectedGeography>;
  lastSyncAt: string | null;
  /** Village-level figures; optional until the camps list sends them. */
  screened: number | null;
  enumerated: number | null;
  mopUpRequired: boolean | null;
}

export interface CampsData {
  camps: Camp[];
  summary: {
    total: number; conducted: number; ongoing: number; villages: number; teams: number; people: number;
    /** Villages whose finished camp closed below the threshold. Null until the API sends it. */
    mopUp: number | null; mopUpThreshold: number | null;
  };
  period: { from: string | null; to: string | null };
  sync: {
    lastSyncAt: string | null; oldestTeamSyncAt: string | null; teamsNeverSynced: number | null; staleCamps: number | null;
    /** Distinct camp teams with a stale camp. Null until the API sends it. */
    staleTeams: number | null;
  };
}

export interface VillageCampData {
  id: string;
  name: string;
  path: string;
  teams: { id: string; name: string }[];
  period: { from: string | null; to: string | null };
  camp: {
    status: string; statusLabel: string; startDate: string | null; endDate: string | null;
    /** The last day a team visited so far; the end date stays blank while the camp is ongoing. */
    lastVisitDate: string | null;
    actualDays: number | null; estimatedDays: number | null; reason: string | null; peopleSeen: number;
  };
  households: number | null;
  population: { estimated: number | null; enumerated: number; screened: number; unscreened: number };
}
