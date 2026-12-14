import type { Role, Scope, ScopeLevel, Session } from "@/types/session";
import { ACCESS_CONFIG } from "./accessConfig";
import { SCREENS, type Screen } from "./screens";

export { SCREENS, type Screen };

export type ScopeField = "state" | "district" | "block" | "phi" | "village" | "team";

/**
 * Everything that depends on the sign-in service's answer, as data. Changing a key name, a role value or
 * who may open a page is an edit to accessConfig.ts and nothing else.
 */
export interface AccessConfig {
  response: {
    /** Path to the user's roles in the login response. `*` walks every item of a list. */
    roles: string | null;
    /** Path to a list of permitted screen names, when the service sends one. */
    permissions: string | null;
    /** Path to each geographic id the service gives the user. */
    scope: Partial<Record<ScopeField, string>>;
  };
  /** The service's role value → the dashboard role. Values not listed here are ignored. */
  roleMap: Record<string, Role>;
  /** When a user matches several roles, the first of these wins; the screens of all of them still apply. */
  rolePriority: readonly Role[];
  /** The service's screen name → the dashboard screen (used only with `response.permissions`). */
  screenNames: Record<string, Screen>;
  /** The service's location id → the dashboard filter id, per field. A field without a map is used as sent. */
  idMap: Partial<Record<ScopeField, Record<string, string>>>;
  screensByRole: Record<Role, readonly Screen[]>;
  /** What a user with no recognised role or permission list may open. */
  unmapped: "allow" | "deny";
}

/** What the login response grants. `permissions` is left out unless the response or the role table decided it. */
export interface AccessGrant { role: Role | null; scope: Scope; permissions?: Screen[] }

const FIELD_LEVEL: Record<ScopeField, ScopeLevel> = {
  state: "state", district: "district", block: "block", phi: "phi", village: "village", team: "camp_team",
};
/** Widest to narrowest, so the narrowest id the service gives decides the scope level. */
const FIELDS = Object.keys(FIELD_LEVEL) as ScopeField[];

const own = <T,>(map: Record<string, T>, key: string): T | undefined =>
  Object.prototype.hasOwnProperty.call(map, key) ? map[key] : undefined;
const unique = <T,>(values: T[]) => [...new Set(values)];
const strings = (values: unknown[]) => values
  .filter((value): value is string | number => typeof value === "string" || typeof value === "number")
  .map((value) => String(value).trim()).filter(Boolean);

/** Reads every value at a dotted path; `*` walks a list and a number picks one item. Missing keys give nothing. */
export function pick(source: unknown, path: string): unknown[] {
  let level: unknown[] = [source];
  for (const key of path.split(".")) {
    const next: unknown[] = [];
    for (const item of level) {
      if (Array.isArray(item)) {
        if (key === "*") next.push(...item);
        else if (/^\d+$/.test(key) && item[Number(key)] !== undefined) next.push(item[Number(key)]);
      } else if (item && typeof item === "object" && Object.prototype.hasOwnProperty.call(item, key)) {
        next.push((item as Record<string, unknown>)[key]);
      }
    }
    level = next;
  }
  return level.flatMap((value) => (Array.isArray(value) ? value : [value])).filter((value) => value != null);
}

/** Turns the login response into a role, a scope and (when known) the screens the user may open. */
export function resolveAccess(source: unknown, config: AccessConfig = ACCESS_CONFIG): AccessGrant {
  const names = config.response.roles ? strings(pick(source, config.response.roles)) : [];
  const matched = unique(names.map((name) => own(config.roleMap, name)).filter((role): role is Role => Boolean(role)));
  const role = config.rolePriority.find((candidate) => matched.includes(candidate)) ?? matched[0] ?? null;

  const scope: Scope = { level: "national" };
  for (const field of FIELDS) {
    const path = config.response.scope[field];
    const sent = path ? strings(pick(source, path))[0] : undefined;
    if (!sent) continue;
    const map = config.idMap[field];
    const id = map ? own(map, sent) : sent;
    if (id) { scope[field] = id; scope.level = FIELD_LEVEL[field]; }
  }

  const grant: AccessGrant = { role, scope };
  const sentScreens = config.response.permissions
    ? unique(strings(pick(source, config.response.permissions)).map((name) => own(config.screenNames, name)).filter((screen): screen is Screen => Boolean(screen)))
    : [];
  const permitted = sentScreens.length ? sentScreens : unique(matched.flatMap((candidate) => [...config.screensByRole[candidate]]));
  if (permitted.length) grant.permissions = permitted;
  return grant;
}

/** The one question every menu item, page guard and button asks. */
export function canAccess(user: Pick<Session, "role" | "permissions">, screen: Screen, config: AccessConfig = ACCESS_CONFIG): boolean {
  if (user.permissions) return user.permissions.includes(screen);
  const allowed = user.role ? config.screensByRole[user.role] : undefined;
  return allowed ? allowed.includes(screen) : config.unmapped === "allow";
}

/** Which screen a URL belongs to, or null for a path that is not a dashboard page. */
export function screenForPath(pathname: string): Screen | null {
  const segment = pathname.split("/")[1];
  return SCREENS.find((screen) => screen === segment) ?? null;
}
