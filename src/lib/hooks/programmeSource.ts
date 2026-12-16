import { useEffect } from "react";
import { useAppDispatch } from "@/lib/hooks/redux";
import type { ThunkAction, UnknownAction } from "@reduxjs/toolkit";
import type { RootState } from "@/store";
import { apiErrorMessage } from "@/lib/api/errors";
import type { useProgrammeQuery } from "@/lib/hooks/useProgrammeQuery";

type ProgrammeQuery = ReturnType<typeof useProgrammeQuery>;

/** The slice of an RTK Query result that feature hooks depend on. */
interface QueryResult { isError: boolean; error?: Parameters<typeof apiErrorMessage>[0]; currentData?: unknown }

export type LoadStatus = "loading" | "succeeded" | "failed";

/**
 * Collapses several endpoint results into one screen state.
 * `required` results gate the screen (first failure wins, after validation errors);
 * `optional` failures are only reported as `partialError`.
 */
export function combineQueries(
  query: Pick<ProgrammeQuery, "skip" | "validationError">,
  required: QueryResult[],
  optional: QueryResult[] = [],
) {
  const failed = required.find((result) => result.isError);
  const error = query.validationError ?? (failed ? apiErrorMessage(failed.error) : null);
  const ready = !query.skip && !error && required.every((result) => Boolean(result.currentData));
  const status: LoadStatus = error ? "failed" : ready ? "succeeded" : "loading";
  const partialError = optional.filter((result) => result.isError).map((result) => apiErrorMessage(result.error)).join(" ") || null;
  return { error, ready, status, partialError };
}

/**
 * Demo/sample mode only: loads the feature's sample slice when its API source is off.
 * Hooks stay unconditional; this is a no-op in API mode.
 */
export function useSampleFallback(
  apiEnabled: boolean,
  query: Pick<ProgrammeQuery, "effectiveFilters" | "session">,
  load: (args: { filters: ProgrammeQuery["effectiveFilters"]; scope: NonNullable<ProgrammeQuery["session"]>["scope"] }) => ThunkAction<unknown, RootState, unknown, UnknownAction>,
) {
  const dispatch = useAppDispatch();
  useEffect(() => {
    if (!apiEnabled && query.session) dispatch(load({ filters: query.effectiveFilters, scope: query.session.scope }));
    // `load` is a stable module-level action creator.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch, query.effectiveFilters, query.session]);
}
