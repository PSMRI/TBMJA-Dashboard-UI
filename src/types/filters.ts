export type Period = "Last 7 days" | "This month" | "This cycle" | "Since launch" | "Custom";

/** Which date the period applies to. The id is the API's `dateBasis` value; add an entry to offer another. */
export type DateBasis = "registration" | "screening";
export const DATE_BASES: { id: DateBasis; name: string }[] = [
  { id: "registration", name: "Registration date" },
  { id: "screening", name: "Screening date" },
];

export const ALL_STATES = "All states";
export const ALL_DISTRICTS = "All districts";
export const ALL_BLOCKS = "All TB units";
export const ALL_PHIS = "All PHIs";
export const ALL_VILLAGES = "All villages";
export const ALL_TEAMS = "All camp teams";
export const ALL_CAMP_STATUS = "All camp statuses";

export type GeographyField = "state" | "district" | "block" | "phi" | "village" | "team";
export type GeographyLevel = "state" | "district" | "tu" | "facility" | "village" | "team";
export type SelectedGeography = Record<GeographyField, string>;

/** DB-01: six geography levels with dependent selections. */
export interface Filters extends SelectedGeography {
  period: Period;
  /** Only used when period is "Custom" (DB-03). */
  from?: string;
  to?: string;
  /** DB-03: Conducted / Ongoing / Not conducted, plus Planned and Postponed. */
  campStatus: string;
  /** Only sent by screens that ask for it (Needs action). */
  dateBasis: DateBasis;
}

export const INITIAL_FILTERS: Filters = {
  period: "This cycle",
  state: ALL_STATES,
  district: ALL_DISTRICTS,
  block: ALL_BLOCKS,
  phi: ALL_PHIS,
  village: ALL_VILLAGES,
  team: ALL_TEAMS,
  campStatus: ALL_CAMP_STATUS,
  dateBasis: "registration",
};
