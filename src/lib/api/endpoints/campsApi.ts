import { baseApi } from "../baseApi";
import { validatedData } from "../adapters/validation";
import { validatedGet } from "../queryFn";
import { parseCamps, parseVillageCamp } from "../adapters/campsAdapter";
import type { CampsData, VillageCampData } from "../contracts/camps";
import type { ApiQueryContext } from "../queryParams";

export const campsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getCamps: build.query<CampsData, ApiQueryContext>({
      queryFn: validatedGet("/api/camps", parseCamps),
    }),
    getVillageSummary: build.query<VillageCampData, ApiQueryContext>({
      async queryFn({ params }, _api, _extra, request) {
        if (!params.village) return { error: { status: "CUSTOM_ERROR", error: "Select a village to load its camp summary." } };
        const response = await request({ url: "/api/dashboard/village-summary", params });
        if (response.error) return { error: response.error };
        const parsed = validatedData(response.data, parseVillageCamp);
        if ("data" in parsed && parsed.data.id !== params.village) {
          return { error: { status: "CUSTOM_ERROR", error: "The API returned a summary for a different village." } };
        }
        return parsed;
      },
    }),
  }),
});

export const { useGetCampsQuery, useGetVillageSummaryQuery } = campsApi;
