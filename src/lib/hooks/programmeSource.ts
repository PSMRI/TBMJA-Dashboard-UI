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
