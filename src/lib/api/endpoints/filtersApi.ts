import { baseApi } from "../baseApi";
import { parseFiltersResponse, parseSuggestions } from "../adapters/filtersAdapter";
import { validatedGet } from "../queryFn";
import type { FilterOption, ProgrammeFilterData } from "../contracts/filters";
import type { ApiQueryContext } from "../queryParams";

export const filtersApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getFilters: build.query<ProgrammeFilterData, ApiQueryContext>({
      queryFn: validatedGet("/api/filters", parseFiltersResponse),
    }),
    suggestGeography: build.query<FilterOption[], ApiQueryContext>({
      queryFn: validatedGet("/api/filters/suggest", parseSuggestions),
    }),
  }),
});

export const { useGetFiltersQuery, useSuggestGeographyQuery } = filtersApi;
