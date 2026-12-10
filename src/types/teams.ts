export interface SyncBarRow {
  team: string;
  daysSinceSync: number;
}

export interface TeamStatusRow {
  team: string;
  tuDistrict: string;
  lastSync: string;
  daysSinceSync: number;
  lastFieldDay: string;
  fieldDays: number;
  screened: number;
  dataChecks: string;
  checksClean: boolean;
}

export interface UserRow {
  /** Present on live rows; sample rows are keyed by employee ID. */
  id?: string;
  name: string;
  employeeId: string;
  username: string;
  role: string;
  blockDistrict: string;
  /** Last four digits only (BRD section 10). */
  maskedContact: string;
  active: boolean;
}

export interface TeamsData {
  notSynced: number;
  totalTeams: number;
  villagesWithData: number;
  syncBars: SyncBarRow[];
  teamStatus: TeamStatusRow[];
  roles: string[];
  inactiveUsers: number;
  totalUsers: number;
  users: UserRow[];
}
