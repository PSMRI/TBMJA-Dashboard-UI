/** Camp statuses the filter bar offers; the API's own status codes are mapped to these labels. */
export const CAMP_STATUSES = ["Planned", "Ongoing", "Conducted", "Postponed", "Not conducted"] as const;
export type CampStatus = (typeof CAMP_STATUSES)[number];
