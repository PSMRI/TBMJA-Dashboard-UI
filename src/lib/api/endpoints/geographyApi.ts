import { baseApi } from "../baseApi";
import { validatedCsv, validatedGet } from "../queryFn";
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
      queryFn: validatedCsv("/api/dashboard/geo/list", geographyListParams),
    }),
    getAdminGeography: build.query<GeographyOptions, ApiQueryContext>({
      queryFn: validatedGet("/api/access/geo-options", parseGeographyOptions),
    }),
  }),
});

export const { useGetGeographyQuery, useGetGeographyListQuery, useExportGeographyMutation, useGetAdminGeographyQuery } = geographyApi;
