import type { UserRow } from "@/types/teams";
import { identifier, list, optionalCount, optionalText, record } from "./validation";

export interface UserListData { rows: UserRow[]; total: number | null; pages: number | null }

/** The API sometimes sends the phone number as the username; show only its last four digits. */
const maskedUsername = (value: string) => (/^\d{8,}$/.test(value) ? `******${value.slice(-4)}` : value);

/**
 * Staff rows from `/api/admin?tab=emp`. Only the masked `mobile` is read, never `ContactNo`.
 * The API has no block/district, so that column is a dash rather than invented.
 */
export function parseAdminUsers(raw: unknown): UserListData {
  const data = record(raw, "users");
  const rows = list(data.rows, "users.rows").map((value): UserRow => {
    const row = record(value, "user");
    const id = identifier(row.id, "user.id");
    if (!id) throw new Error("Invalid API response: user needs an ID.");
    return {
      id,
      name: optionalText(row.name) ?? "—",
      employeeId: identifier(row.EmployeeID, "user.EmployeeID") || "—",
      username: maskedUsername(optionalText(row.UserName) ?? "") || "—",
      role: optionalText(row.role) ?? "—",
      blockDistrict: "—",
      maskedContact: optionalText(row.mobile) ?? "—",
      active: /^active$/i.test(optionalText(row.status) ?? ""),
    };
  });
  const paging = data.paging && typeof data.paging === "object" ? data.paging as Record<string, unknown> : {};
  return {
    rows,
    total: optionalCount(data.total) ?? optionalCount(paging.total),
    pages: optionalCount(data.pages) ?? optionalCount(paging.pages),
  };
}
