import type { ChartExplanation, MetricExplanation } from "../contracts/explanation";
import { optionalText } from "./validation";

const METRIC_TEXT_KEYS = [
  "meaning", "recordsCounted", "formula", "numerator", "denominator", "dateRule",
  "filterRules", "eligibility", "rounding", "missingValues", "zeroDenominator",
] as const;

const clean = (value: unknown): string | null => optionalText(value)?.trim() || null;
const isObject = (value: unknown): value is Record<string, unknown> => Boolean(value) && typeof value === "object" && !Array.isArray(value);

function parseMetric(value: unknown): MetricExplanation | null {
  if (!isObject(value)) return null;
  const label = clean(value.label);
  if (!label) return null;
  const metric = { id: clean(value.id) ?? label, label } as MetricExplanation;
  for (const key of METRIC_TEXT_KEYS) metric[key] = clean(value[key]);
  return metric;
}

/**
 * Lenient: help text must never break a chart. Anything missing or malformed is
 * dropped and the chart simply shows no info button. All values are plain text.
 */
export function parseExplanation(raw: unknown): ChartExplanation | undefined {
  if (!isObject(raw)) return undefined;
  const summary = clean(raw.summary);
  if (!summary) return undefined;
  const metrics = Array.isArray(raw.metrics) ? raw.metrics.map(parseMetric).filter((m): m is MetricExplanation => m !== null) : [];
  return { summary, formula: clean(raw.formula), source: clean(raw.source), metrics };
}

/**
 * One API explanation can describe several charts (metric ids like `sex.Male`,
 * `path.TB detected`). `scope` keeps only the metrics of one chart; when the API
 * explains none of them, the chart gets no explanation rather than another chart's.
 */
export function pickExplanation(explanation: ChartExplanation | undefined, scope?: string): ChartExplanation | undefined {
  if (!explanation || !scope) return explanation;
  const prefix = `${scope}.`;
  const metrics = explanation.metrics.filter((metric) => metric.id.startsWith(prefix));
  return metrics.length > 0 ? { ...explanation, metrics } : undefined;
}
