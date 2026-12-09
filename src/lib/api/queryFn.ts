import type { FetchArgs, FetchBaseQueryError, FetchBaseQueryMeta } from "@reduxjs/toolkit/query";
import { validatedData } from "./adapters/validation";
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
) {
  return async (arg: Arg, _api: unknown, _extra: unknown, request: Request) => {
    const response = await request({ url, params: buildParams(arg) });
    return response.error ? { error: response.error } : validatedData(response.data, parse);
  };
}
