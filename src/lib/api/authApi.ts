import type { Session } from "@/types/session";
import { BLOCKS, DISTRICTS, PHIS, STATES, TEAMS, VILLAGES } from "@/lib/data/geography";
import { mockDelay } from "./client";

/**
 * Demo scopes are derived from the real geography rather than hard-coded
 * strings, so they cannot drift out of sync with it. Hard-coding a TB unit
 * name is how four accounts once ended up scoped to a unit that no longer
 * existed, which showed as an empty dashboard rather than an error.
 */
const MH = STATES[0];                                        // Maharashtra
const NDB = DISTRICTS[0];                                    // Nandurbar
const BLOCK = BLOCKS.find((b) => b.district === NDB.id)!;    // Navapur TU
const PHI = PHIS.find((p) => p.block === BLOCK.id)!;         // PHC Khandbara
const VILLAGE = VILLAGES.find((v) => v.phi === PHI.id)!;
const TEAM = TEAMS.find((t) => t.block === BLOCK.id)!;

/** Shown on the login page. Not actually checked — any password logs in. */
export const DEMO_PASSWORD = "Demo@123";

/**
 * One demo account per role (BRD section 4). The `scope` field is what narrows
 * the data: filters are pre-set to it and cannot be widened beyond it (DB-02).
 */
export const DEMO_ACCOUNTS: Session[] = [
  {
    userId: "u-national", name: "National Admin", role: "NATIONAL_ADMIN",
    scopeLabel: "National Admin · All states", scope: { level: "national" },
  },
  {
    userId: "u-state", name: "State Admin", role: "STATE_ADMIN",
    scopeLabel: `State Admin · ${MH.name}`,
    scope: { level: "state", state: MH.id },
  },
  {
    userId: "u-district", name: "District Admin", role: "DISTRICT_ADMIN",
    scopeLabel: `District Admin · ${NDB.name}`,
    scope: { level: "district", state: MH.id, district: NDB.id },
  },
  {
    userId: "u-block", name: "Block/TU Admin", role: "BLOCK_TU_ADMIN",
    scopeLabel: `Block/TU Admin · ${BLOCK.name}`,
    scope: { level: "block", state: MH.id, district: NDB.id, block: BLOCK.id },
  },
  {
    userId: "u-phi", name: "PHI Admin", role: "PHI_ADMIN",
    scopeLabel: `PHI Admin · ${PHI.name}`,
    scope: { level: "phi", state: MH.id, district: NDB.id, block: BLOCK.id, phi: PHI.id },
  },
  {
    userId: "u-village", name: "Village User", role: "VILLAGE_USER",
    scopeLabel: `Village User · ${VILLAGE.name}`,
    scope: {
      level: "village", state: MH.id, district: NDB.id,
      block: BLOCK.id, phi: PHI.id, village: VILLAGE.id,
    },
  },
  {
    userId: "u-campteam", name: "Camp Team Lead", role: "CAMP_TEAM_LEAD",
    scopeLabel: `Camp Team Lead · ${TEAM.name}`,
    scope: { level: "camp_team", state: MH.id, district: NDB.id, block: BLOCK.id, team: TEAM.id },
  },
  {
    userId: "u-sysadmin", name: "System Admin", role: "SYSTEM_ADMIN",
    scopeLabel: "System Admin · Platform-wide", scope: { level: "national" },
  },
  {
    userId: "u-stores", name: "Stores Manager", role: "STORES_MANAGER",
    scopeLabel: `Stores Manager · ${MH.name}`,
    scope: { level: "state", state: MH.id },
  },
];

export const DEMO_LOGIN_MAP: Record<string, Session> = {
  "national.admin": DEMO_ACCOUNTS[0],
  "state.admin": DEMO_ACCOUNTS[1],
  "district.admin": DEMO_ACCOUNTS[2],
  "block.admin": DEMO_ACCOUNTS[3],
  "phi.admin": DEMO_ACCOUNTS[4],
  "village.user": DEMO_ACCOUNTS[5],
  "campteam.lead": DEMO_ACCOUNTS[6],
  "system.admin": DEMO_ACCOUNTS[7],
  "stores.manager": DEMO_ACCOUNTS[8],
};

export const DEMO_USERNAME_BY_USER_ID: Record<string, string> = Object.fromEntries(
  Object.entries(DEMO_LOGIN_MAP).map(([username, account]) => [account.userId, username])
);

/**
 * Today: fakes a login, always succeeds, password is not checked.
 * Later: POST to /api/auth/login, handle the OTP challenge, and read the real
 * session (including server-resolved scope) from /api/auth/me.
 */
export function login(username: string): Promise<Session> {
  const matched = DEMO_LOGIN_MAP[username.trim().toLowerCase()];
  return mockDelay(matched ?? DEMO_ACCOUNTS[2], 500);
}
