import type { LoginData } from "@/lib/api/contracts/auth";
import type { Session } from "@/types/session";

/**
 * The login response carries service roles but no dashboard role and no geographic scope, so neither
 * is invented here: the role stays null and the API limits the data by the token it receives.
 */
export function sessionFromLogin(login: LoginData): Session {
  return {
    userId: login.userId, name: login.name, role: null,
    scopeLabel: login.designation ?? login.roles[0] ?? login.username,
    scope: { level: "national" },
  };
}
