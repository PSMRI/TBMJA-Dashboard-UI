import { resolveAccess } from "@/lib/access/access";
import type { LoginData } from "../contracts/auth";
import { identifier, optionalText, record, text } from "./validation";

const tidy = (value: string) => value.replace(/\s+/g, " ").trim();

/** Service roles named in the response, once each. They are not dashboard roles. */
function serviceRoles(value: unknown): string[] {
  const names = new Set<string>();
  for (const privilege of Array.isArray(value) ? value : []) {
    const roles = privilege && typeof privilege === "object" ? (privilege as Record<string, unknown>).roles : undefined;
    for (const role of Array.isArray(roles) ? roles : []) {
      const name = role && typeof role === "object" ? optionalText((role as Record<string, unknown>).RoleName) : null;
      if (name?.trim()) names.add(tidy(name));
    }
  }
  return [...names];
}

/**
 * The login service's answer, reduced to what the dashboard needs.
 * Contact details, privileges and refresh data in the response are deliberately not kept.
 */
export function parseLogin(raw: unknown): LoginData {
  const body = record(raw, "login");
  const data = body.data && typeof body.data === "object" && !Array.isArray(body.data) ? body.data as Record<string, unknown> : null;
  if (!data || data.isAuthenticated !== true) {
    const reason = typeof body.errorMessage === "string" ? body.errorMessage.trim() : "";
    throw new Error(reason && reason !== "Success" ? reason : "Sign-in failed. Check your username and password.");
  }
  const userId = identifier(data.userID, "userID");
  if (!userId) throw new Error("Invalid API response: userID is missing.");
  const username = tidy(text(data.userName, "userName"));
  const designation = data.designation && typeof data.designation === "object"
    ? optionalText((data.designation as Record<string, unknown>).designationName) : null;
  return {
    userId, username, token: optionalText(data.jwtToken)?.trim() || null, key: optionalText(data.key)?.trim() || null,
    name: tidy(optionalText(data.fullName) ?? "") || username,
    designation: designation ? tidy(designation) || null : null,
    roles: serviceRoles(data.previlegeObj), access: resolveAccess(data),
  };
}
