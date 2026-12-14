import { baseApi } from "../baseApi";
import { validatedGet } from "../queryFn";
import {
  parseAnalysis, parseBreakdown, parseCoverage, parseFollowup, parseHouseholds, parseIndicators, parseMatrix,
  parseOutcomes, parseRegistrations, parseUnscreened, parseWeekly,
} from "../adapters/dashboardAdapter";
import type {
  AnalysisData, BreakdownData, CoverageData, FollowupData, HouseholdsData, IndicatorsData, RegistrationsData,
  ScreenedMatrixData, UnscreenedData, WeeklyData,
} from "../contracts/dashboard";
import type { OutcomesResponse } from "@/types/live";
import type { ApiQueryContext } from "../queryParams";

export const dashboardApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getIndicators: build.query<IndicatorsData, ApiQueryContext>({
      queryFn: validatedGet("/api/dashboard/indicators", parseIndicators),
    }),
    getOutcomes: build.query<OutcomesResponse, ApiQueryContext>({
      queryFn: validatedGet("/api/dashboard/outcomes", parseOutcomes),
    }),
    getMatrix: build.query<ScreenedMatrixData, ApiQueryContext>({
      queryFn: validatedGet("/api/dashboard/matrix", parseMatrix),
    }),
    getUnscreened: build.query<UnscreenedData, ApiQueryContext>({
      queryFn: validatedGet("/api/dashboard/unscreened", parseUnscreened),
    }),
    getRegistrations: build.query<RegistrationsData, ApiQueryContext>({
      queryFn: validatedGet("/api/dashboard/registrations", parseRegistrations),
    }),
    getHouseholds: build.query<HouseholdsData, ApiQueryContext>({
      queryFn: validatedGet("/api/dashboard/households", parseHouseholds),
    }),
    getCoverage: build.query<CoverageData, ApiQueryContext>({
      queryFn: validatedGet("/api/dashboard/coverage", parseCoverage),
    }),
    getWeekly: build.query<WeeklyData, ApiQueryContext>({
      queryFn: validatedGet("/api/dashboard/weekly", parseWeekly),
    }),
    getAnalysis: build.query<AnalysisData, ApiQueryContext>({
      queryFn: validatedGet("/api/dashboard/analysis", parseAnalysis),
    }),
    getBreakdown: build.query<BreakdownData, ApiQueryContext>({
      queryFn: validatedGet("/api/dashboard/breakdown", parseBreakdown),
    }),
    getFollowup: build.query<FollowupData, ApiQueryContext>({
      queryFn: validatedGet("/api/dashboard/followup", parseFollowup),
    }),
  }),
});

export const {
  useGetIndicatorsQuery, useGetOutcomesQuery, useGetMatrixQuery, useGetUnscreenedQuery,
  useGetRegistrationsQuery, useGetHouseholdsQuery, useGetCoverageQuery, useGetWeeklyQuery, useGetAnalysisQuery, useGetBreakdownQuery, useGetFollowupQuery,
} = dashboardApi;
