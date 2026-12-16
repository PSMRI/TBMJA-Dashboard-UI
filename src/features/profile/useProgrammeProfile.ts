"use client";

import { useEffect } from "react";
import { useAppDispatch, useAppSelector } from "@/lib/hooks/redux";
import { USE_API_DASHBOARD } from "@/lib/programme/config";
import { apiErrorMessage } from "@/lib/api/errors";
import { useGetBeneficiaryProfileQuery } from "@/lib/api/endpoints/beneficiaryApi";
import { loadProfile } from "@/store/slices/profileSlice";
import { profileModel } from "./profileModel";

export function useProgrammeProfile(id: string) {
  const dispatch = useAppDispatch();
  const sample = useAppSelector((state) => state.profile);
  const filters = useAppSelector((state) => state.filters);
  const session = useAppSelector((state) => state.auth.session);
  // A record is opened by ID alone, so the period and geography filters play no part in it.
  const record = useGetBeneficiaryProfileQuery({ id, sessionKey: session?.userId ?? "" }, { skip: !USE_API_DASHBOARD || !session });

  useEffect(() => {
    if (!USE_API_DASHBOARD && session) dispatch(loadProfile({ id, filters, scope: session.scope }));
  }, [dispatch, id, filters, session]);

  if (!USE_API_DASHBOARD) return { data: sample.data, status: sample.status, error: sample.error, refetch: undefined };
  const error = record.isError ? apiErrorMessage(record.error) : null;
  const data = record.currentData ? profileModel(record.currentData) : null;
  return {
    data,
    // A loaded record stays on screen when a later refresh fails; the error is then only a notice.
    status: data ? "succeeded" as const : error ? "failed" as const : "loading" as const,
    error,
    // A new request returns new file links; the X-ray viewer's Retry uses it.
    refetch: record.refetch,
  };
}
