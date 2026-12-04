/** Indian digit grouping: 487538 -> "4,87,538" */
export function formatIndianNumber(value: number): string {
  return value.toLocaleString("en-IN");
}

export function formatPercent(value: number, decimals = 1): string {
  return `${value.toFixed(decimals)}%`;
}

export function formatPerLakh(count: number, screened: number): string {
  if (screened === 0) return "—";
  return formatIndianNumber(Math.round((count * 100000) / screened));
}

export function formatAgeingDays(days: number): string {
  return `${days} d`;
}
