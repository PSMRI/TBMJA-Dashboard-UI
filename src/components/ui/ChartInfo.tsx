"use client";

import { InfoButton } from "./InfoButton";
import { useChartExplanation, type ExplanationSource } from "@/lib/hooks/useChartExplanation";
import type { ApiQueryContext } from "@/lib/api/queryParams";

/** Drop into `PanelHeader info={…}`: renders nothing unless the API sent an explanation for this source. */
export function ChartInfo({ source, scope, context }: { source: ExplanationSource; scope?: string; context?: ApiQueryContext }) {
  const explanation = useChartExplanation(source, scope, context);
  return explanation ? <InfoButton explanation={explanation} /> : null;
}
