import { baseApi } from "../baseApi";
import { validatedData } from "../adapters/validation";
import { parseBeneficiaryProfile } from "../adapters/beneficiaryProfileAdapter";
import type { BeneficiaryProfileData } from "../contracts/beneficiaryProfile";
import { jsonWithExactIds } from "../exactIds";
import { validatedCsv, validatedGet } from "../queryFn";
import { parseBeneficiaries } from "../adapters/beneficiariesAdapter";
import type { BeneficiaryExportQuery, BeneficiaryListData, BeneficiaryListQuery } from "../contracts/beneficiaries";
import type { ApiQueryParams } from "../queryParams";

/** Shared by the list and its CSV export, so the file always matches what is on screen. */
export function beneficiaryParams({ params, q, view, outcome }: BeneficiaryExportQuery): ApiQueryParams {
  return { ...params, ...(q ? { q } : {}), ...(view ? { view } : {}), ...(outcome ? { outcome } : {}) };
}

export const beneficiaryApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getBeneficiaries: build.query<BeneficiaryListData, BeneficiaryListQuery>({
      queryFn: validatedGet("/api/beneficiaries", parseBeneficiaries,
        (args: BeneficiaryListQuery) => ({ ...beneficiaryParams(args), page: String(args.page) }), jsonWithExactIds),
    }),
    // One record, by ID. It carries no period or geography filters: the server decides whether this user may see it.
    getBeneficiaryProfile: build.query<BeneficiaryProfileData, { id: string; sessionKey: string }>({
      async queryFn({ id }, _api, _extra, request) {
        const response = await request({ url: `/api/dashboard/beneficiary/${encodeURIComponent(id)}`, responseHandler: jsonWithExactIds });
        if (response.error) {
          return response.error.status === 404
            ? { error: { status: "CUSTOM_ERROR" as const, error: "This beneficiary was not found, or is outside your area." } }
            : { error: response.error };
        }
        const parsed = validatedData(response.data, parseBeneficiaryProfile);
        if ("data" in parsed && parsed.data.id !== id) {
          return { error: { status: "CUSTOM_ERROR" as const, error: "The API returned a different beneficiary." } };
        }
        return parsed;
      },
    }),
    exportBeneficiaries: build.mutation<string, BeneficiaryExportQuery>({
      queryFn: validatedCsv("/api/beneficiaries", beneficiaryParams),
    }),
  }),
});

export const { useGetBeneficiariesQuery, useGetBeneficiaryProfileQuery, useExportBeneficiariesMutation } = beneficiaryApi;
