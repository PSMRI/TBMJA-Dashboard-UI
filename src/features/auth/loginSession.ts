import type { LoginData } from "@/lib/api/contracts/auth";
import type { Session } from "@/types/session";

/**
 * Role, scope and screens come from the access config (lib/access), which leaves them unset until the
 * login service names them. Nothing is invented here: the API limits the data by the token it receives.
 */
export function sessionFromLogin(login: LoginData): Session {
  const { role, scope, permissions } = login.access;
  return {
    userId: login.userId, name: login.name, role,
    scopeLabel: login.designation ?? login.roles[0] ?? login.username,
    scope, ...(permissions ? { permissions } : {}),
  };
}
