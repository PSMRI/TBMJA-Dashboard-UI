import type { FetchBaseQueryError } from "@reduxjs/toolkit/query";

export function record(value: unknown, label: string): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(`Invalid API response: ${label} must be an object.`);
  return value as Record<string, unknown>;
}

export function identifier(value: unknown, label: string): string {
  if (value === null || value === undefined || value === "") return "";
  if (typeof value === "number" && Number.isFinite(value) && !Number.isSafeInteger(value)) {
    throw new Error(`Invalid API response: ${label} is too long to read as a number; the API must send it as text.`);
  }
  if (typeof value === "string" || (typeof value === "number" && Number.isFinite(value))) return String(value);
  throw new Error(`Invalid API response: ${label} must be an ID.`);
}

export function count(value: unknown, label: string): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) throw new Error(`Invalid API response: ${label} must be a non-negative count.`);
  return value;
}

export const optionalText = (value: unknown): string | null => typeof value === "string" ? value : null;

/** Nullable ISO calendar dates, without accepting rollovers such as 30 February. */
export function calendarDate(value: unknown, label: string): string | null {
  if (value == null) return null;
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)
    || !Number.isFinite(Date.parse(value)) || new Date(value).toISOString().slice(0, 10) !== value) {
    throw new Error(`Invalid API response: ${label} must be a valid calendar date.`);
  }
  return value;
}

export function list(value: unknown, label: string): unknown[] {
  if (!Array.isArray(value)) throw new Error(`Invalid API response: ${label} must be a list.`);
  return value;
}

export function text(value: unknown, label: string): string {
  if (typeof value !== "string" || !value.trim()) throw new Error(`Invalid API response: ${label} must be text.`);
  return value;
}

export function percentage(value: unknown, label: string): number | null {
  if (value == null) return null;
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) throw new Error(`Invalid API response: ${label} must be a percentage.`);
  return value;
}

/** For optional extras: anything that is not a whole non-negative number becomes null instead of failing the screen. */
export const optionalCount = (value: unknown): number | null => typeof value === "number" && Number.isInteger(value) && value >= 0 ? value : null;

export const nullableCount = (value: unknown, label: string): number | null => value == null ? null : count(value, label);

/** Strict reporting period: valid calendar dates that are not reversed. */
export function reportingPeriod(value: unknown): { from: string | null; to: string | null } {
  const row = record(value, "period");
  const from = calendarDate(row.from, "period.from");
  const to = calendarDate(row.to, "period.to");
  if (from && to && from > to) throw new Error("Invalid API response: reporting period is reversed.");
  return { from, to };
}

/** Reused by endpoint modules so invalid payloads become ordinary query errors. */
export function validatedData<T>(raw: unknown, parse: (value: unknown) => T): { data: T } | { error: FetchBaseQueryError } {
  try { return { data: parse(raw) }; }
  catch (error) {
    return { error: { status: "CUSTOM_ERROR", error: error instanceof Error ? error.message : "Invalid API response." } };
  }
}
