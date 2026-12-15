import { ALL_CAMP_STATUS, type DateBasis, type Filters } from "@/types/filters";
import type { ApiQueryParams } from "@/lib/api/queryParams";
import { GEOGRAPHY_FIELDS } from "./geography";

/** Current reporting day in India, independent of the browser's time zone. */
export function reportingDay(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(now);
  const part = (type: string) => parts.find((p) => p.type === type)!.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

function validDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value)
    && Number.isFinite(Date.parse(value))
    && new Date(value).toISOString().slice(0, 10) === value;
}

export function dateParams(
  filters: Pick<Filters, "period" | "from" | "to">,
  today = reportingDay(),
  programmeStart = "",
): ApiQueryParams {
  let from: string;
  let to = today;
  switch (filters.period) {
    // The API resolves its default reporting range; do not invent camp dates.
    case "This cycle": return {};
    case "Last 7 days": {
      const start = new Date(`${today}T00:00:00Z`);
      start.setUTCDate(start.getUTCDate() - 6);
      from = start.toISOString().slice(0, 10);
      break;
    }
    case "This month": from = `${today.slice(0, 7)}-01`; break;
    case "Since launch":
      if (!programmeStart) throw new Error("Set the programme start date to use Since launch.");
      from = programmeStart;
      break;
    case "Custom": from = filters.from ?? ""; to = filters.to ?? ""; break;
  }
  if (!validDate(from) || !validDate(to)) throw new Error("Choose valid From and To dates.");
  if (from > to) throw new Error("The From date must be on or before the To date.");
  return { from, to };
}

export function toApiFilterParams(filters: Filters, today = reportingDay(), programmeStart = ""): ApiQueryParams {
  const params = dateParams(filters, today, programmeStart);
  for (const { field, parameter, all } of GEOGRAPHY_FIELDS) {
    if (filters[field] && filters[field] !== all) params[parameter] = filters[field];
  }
  if (filters.campStatus !== ALL_CAMP_STATUS) {
    params.campStatus = filters.campStatus.toUpperCase().replaceAll(" ", "_");
  }
  return params;
}

/** For the screens whose API takes a date basis; other endpoints never receive the parameter. */
export const withDateBasis = (params: ApiQueryParams, dateBasis: DateBasis): ApiQueryParams => ({ ...params, dateBasis });
