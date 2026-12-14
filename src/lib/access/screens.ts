/** Every dashboard page a role can be allowed to open. The value is the first URL segment of the page. */
export const SCREENS = [
  "overview", "villages", "screening", "needs-action", "cascade", "fcsds", "beneficiaries", "teams-data",
] as const;
export type Screen = (typeof SCREENS)[number];
