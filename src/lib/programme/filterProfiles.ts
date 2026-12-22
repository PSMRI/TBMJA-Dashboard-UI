import { screenForPath, type Screen } from "@/lib/access/access";
import type { Period } from "@/types/filters";

/** What the shared filter bar offers on a screen. A screen with no entry gets the default. */
export interface FilterProfile {
  /** Quick period buttons; "Custom" is always available. */
  periods: Period[];
  /** Show the "filter by" date-basis dropdown. */
  dateBasis: boolean;
  /** Show the From/To pickers at all times, instead of behind the "Custom" button. */
  rangeAlways: boolean;
}

const DEFAULT_PROFILE: FilterProfile = { periods: ["Last 7 days", "This month", "This cycle", "Since launch"], dateBasis: false, rangeAlways: false };

/** The user picks which date the figures are counted by, and the dates themselves. */
const BY_DATE_BASIS: FilterProfile = { periods: [], dateBasis: true, rangeAlways: true };

/** Add a screen here once its API accepts `dateBasis`. */
const PROFILES: Partial<Record<Screen, FilterProfile>> = {
  overview: BY_DATE_BASIS, villages: BY_DATE_BASIS, screening: BY_DATE_BASIS, "needs-action": BY_DATE_BASIS, cascade: BY_DATE_BASIS, fcsds: BY_DATE_BASIS,
  // The assistant answers with the same filters as the pages it links to.
  assistant: BY_DATE_BASIS,
};

export function filterProfileFor(pathname: string | null): FilterProfile {
  const screen = screenForPath(pathname ?? "");
  return (screen && PROFILES[screen]) || DEFAULT_PROFILE;
}
