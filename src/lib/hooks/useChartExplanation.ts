"use client";

import { useMemo } from "react";
import { useAppSelector } from "./redux";
import { useProgrammeQuery } from "./useProgrammeQuery";
import { campsApi } from "@/lib/api/endpoints/campsApi";
import { dashboardApi } from "@/lib/api/endpoints/dashboardApi";
import { pickExplanation } from "@/lib/api/adapters/explanationAdapter";
import type { ChartExplanation, WithExplanation } from "@/lib/api/contracts/explanation";
import type { RootState } from "@/store";
import type { ApiQueryContext } from "@/lib/api/queryParams";

interface CachedEndpoint { select: (arg: ApiQueryContext) => (state: RootState) => { data?: unknown } }

/** Which cached API response a chart's explanation comes from. */
const SOURCES = {
  outcomes: dashboardApi.endpoints.getOutcomes,
  indicators: dashboardApi.endpoints.getIndicators,
  matrix: dashboardApi.endpoints.getMatrix,
  unscreened: dashboardApi.endpoints.getUnscreened,
  weekly: dashboardApi.endpoints.getWeekly,
  analysis: dashboardApi.endpoints.getAnalysis,
  breakdown: dashboardApi.endpoints.getBreakdown,
  camps: campsApi.endpoints.getCamps,
} satisfies Record<string, unknown>;

export type ExplanationSource = keyof typeof SOURCES;

/**
 * Reads the `explanation` the API sent with a chart's data, straight from the
 * RTK Query cache entry the feature hook already fetched (same filters, same
 * session). Returns undefined when nothing was fetched or the API sent none, so
 * demo/sample screens simply show no info button. `scope` limits a shared
 * explanation to one chart's metrics (see pickExplanation).
 */
export function useChartExplanation(source: ExplanationSource, scope?: string): ChartExplanation | undefined {
  const { params, sessionKey } = useProgrammeQuery().context;
  const select = useMemo(
    () => (SOURCES[source] as unknown as CachedEndpoint).select({ params, sessionKey }),
    [source, params, sessionKey],
  );
  const fromApi = useAppSelector((state) => (select(state).data as WithExplanation | undefined)?.explanation);
  return useMemo(() => pickExplanation(fromApi, scope), [fromApi, scope]);
}
