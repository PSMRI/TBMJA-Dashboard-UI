"use client";

import { InfoButton } from "./InfoButton";
import { useChartExplanation, type ExplanationSource } from "@/lib/hooks/useChartExplanation";

/** Drop into `PanelHeader info={…}`: renders nothing unless the API sent an explanation for this source. */
export function ChartInfo({ source, scope }: { source: ExplanationSource; scope?: string }) {
  const explanation = useChartExplanation(source, scope);
  return explanation ? <InfoButton explanation={explanation} /> : null;
}
