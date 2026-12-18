import type { FetchArgs, FetchBaseQueryError, FetchBaseQueryMeta } from "@reduxjs/toolkit/query";
import { parseExplanation } from "./adapters/explanationAdapter";
import { API_EXPORT_TIMEOUT_MS } from "./config";
import { validatedData } from "./adapters/validation";
import type { WithExplanation } from "./contracts/explanation";
import type { ApiQueryParams } from "./queryParams";

type Request = (arg: string | FetchArgs) => PromiseLike<
  { data: unknown; error?: undefined; meta?: FetchBaseQueryMeta } | { data?: undefined; error: FetchBaseQueryError; meta?: FetchBaseQueryMeta }
>;

/**
 * Shared RTK Query `queryFn` for a validated GET: request the URL, then run the
 * response through its adapter. Transport errors pass through unchanged and
 * adapter exceptions become CUSTOM_ERROR results (see `validatedData`).
 */
export function validatedGet<Arg extends { params: ApiQueryParams }, Result>(
  url: string,
  parse: (raw: unknown) => Result,
  buildParams: (arg: Arg) => ApiQueryParams = (arg) => arg.params,
  responseHandler?: (response: Response) => Promise<unknown>,
) {
  return async (arg: Arg, _api: unknown, _extra: unknown, request: Request) => {
    const response = await request({ url, params: buildParams(arg), ...(responseHandler ? { responseHandler } : {}) });
    if (response.error) return { error: response.error };
    const parsed = validatedData(response.data, parse);
    if ("error" in parsed) return parsed;
    return { data: withExplanation(parsed.data, response.data) };
  };
}

/**
 * Shared RTK Query `queryFn` for a CSV export: asks for text/csv and returns the file as text.
 * HTML or JSON answers (login pages, error bodies) are rejected rather than saved as a "file".
 */
export function validatedCsv<Arg>(url: string, buildParams: (arg: Arg) => ApiQueryParams) {
  return async (arg: Arg, _api: unknown, _extra: unknown, request: Request) => {
    const response = await request({ url, params: { ...buildParams(arg), format: "csv" }, headers: { Accept: "text/csv" }, responseHandler: "text", timeout: API_EXPORT_TIMEOUT_MS });
    if (response.error) return { error: response.error };
    if (typeof response.data !== "string" || !response.meta?.response?.headers.get("content-type")?.toLowerCase().includes("text/csv")) {
      return { error: { status: "CUSTOM_ERROR" as const, error: "The export endpoint did not return a CSV file." } };
    }
    return { data: response.data };
  };
}

/**
 * Carries the API's optional `explanation` (chart help text) next to the parsed
 * data, so individual adapters need not know about it. Only plain objects get it,
 * and only when the API sent a valid one; otherwise the data is returned untouched.
 */
function withExplanation<Result>(data: Result, raw: unknown): Result {
  if (!data || typeof data !== "object" || Array.isArray(data) || !raw || typeof raw !== "object") return data;
  const explanation = parseExplanation((raw as Record<string, unknown>).explanation);
  return explanation ? { ...data, explanation } as Result & WithExplanation : data;
}
