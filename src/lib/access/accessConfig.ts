import type { Role } from "@/types/session";
import type { AccessConfig } from "./access";
import { SCREENS } from "./screens";

const everyScreen = SCREENS;

/**
 * The single place that says how the login response maps to access, and who may open which page.
 *
 * - Backend renamed a key or a role   → edit `response` / `roleMap`.
 * - Restrict or allow a page for a role → edit that role's list in `screensByRole`.
 * - Backend starts sending screen permissions → set `response.permissions` and fill `screenNames`;
 *   the role table is then ignored for users who receive a list.
 *
 * The defaults are deliberately open: the sign-in service has not yet named a dashboard role or a
 * geographic scope, so nothing here is guessed. Data limits are enforced by the API from the token;
 * this file only decides what the screens show.
 */
export const ACCESS_CONFIG: AccessConfig = {
  response: {
    roles: "previlegeObj.*.roles.*.RoleName",
    permissions: null,
    // e.g. { state: "previlegeObj.0.stateID", district: "facilityData.location.districtId" }
    scope: {},
  },
  roleMap: {},
  rolePriority: [
    "SYSTEM_ADMIN", "NATIONAL_ADMIN", "STATE_ADMIN", "STORES_MANAGER", "DISTRICT_ADMIN",
    "BLOCK_TU_ADMIN", "PHI_ADMIN", "CAMP_TEAM_LEAD", "VILLAGE_USER",
  ] satisfies Role[],
  screenNames: {},
  idMap: {},
  screensByRole: {
    NATIONAL_ADMIN: everyScreen,
    STATE_ADMIN: everyScreen,
    DISTRICT_ADMIN: everyScreen,
    BLOCK_TU_ADMIN: everyScreen,
    PHI_ADMIN: everyScreen,
    VILLAGE_USER: everyScreen,
    CAMP_TEAM_LEAD: everyScreen,
    SYSTEM_ADMIN: everyScreen,
    STORES_MANAGER: everyScreen,
  },
  unmapped: "allow",
};
