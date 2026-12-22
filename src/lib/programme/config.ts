/** Public programme configuration. Every screen reads the programme API; there is no sample-data mode. */

export const PROGRAMME_START_DATE = process.env.NEXT_PUBLIC_PROGRAMME_START_DATE ?? "";

/** The fleet console the "Fleet" menu item opens. Set per environment; there is no default, and without it the menu item stays a placeholder. */
export const FLEET_URL = process.env.NEXT_PUBLIC_FLEET_URL;
