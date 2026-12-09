import { baseApi } from "../baseApi";
import { validatedGet } from "../queryFn";
import { parseGeographyList, parseGeographySummary } from "../adapters/geographyAdapter";
import { parseGeographyOptions } from "../adapters/filtersAdapter";
import type { GeographyOptions } from "../contracts/filters";
import type { GeographyExportQuery, GeographyList, GeographyListQuery, GeographySummary } from "../contracts/geography";
import type { ApiQueryContext, ApiQueryParams } from "../queryParams";

export function geographyListParams({ params, level, status }: GeographyExportQuery): ApiQueryParams {
  return { ...params, level, ...(status === "all" ? {} : { status }) };
}

export const geographyApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getGeography: build.query<GeographySummary, ApiQueryContext>({
      queryFn: validatedGet("/api/dashboard/geo", parseGeographySummary),
    }),
    getGeographyList: build.query<GeographyList, GeographyListQuery>({
      queryFn: validatedGet(
        "/api/dashboard/geo/list", parseGeographyList,
        (args: GeographyListQuery) => ({ ...geographyListParams(args), page: String(args.page), pageSize: String(args.pageSize) }),
      ),
    }),
    exportGeography: build.mutation<string, GeographyExportQuery>({
      async queryFn(args, _api, _extra, request) {
        const response = await request({
          url: "/api/dashboard/geo/list", params: { ...geographyListParams(args), format: "csv" },
          headers: { Accept: "text/csv" }, responseHandler: "text",
        });
        if (response.error) return { error: response.error };
        if (typeof response.data !== "string" || !response.meta?.response?.headers.get("content-type")?.toLowerCase().includes("text/csv")) {
          return { error: { status: "CUSTOM_ERROR", error: "The export endpoint did not return a CSV file." } };
        }
        return { data: response.data };
      },
    }),
    getAdminGeography: build.query<GeographyOptions, ApiQueryContext>({
      queryFn: validatedGet("/api/access/geo-options", parseGeographyOptions),
    }),
  }),
});

export const { useGetGeographyQuery, useGetGeographyListQuery, useExportGeographyMutation, useGetAdminGeographyQuery } = geographyApi;
