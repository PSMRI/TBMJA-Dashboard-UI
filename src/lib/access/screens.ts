/** Every dashboard page a role can be allowed to open. The value is the first URL segment of the page. */
export const SCREENS = [
  "overview", "villages", "screening", "needs-action", "cascade", "fcsds", "beneficiaries", "teams-data", "assistant",
  // Other programme modules, listed in the menu so roles can be allowed or hidden for them like any page.
  "inventory", "micro-planning", "fleet", "admin",
] as const;
export type Screen = (typeof SCREENS)[number];
