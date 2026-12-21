import type { Screen } from "@/lib/access/access";
import { FLEET_URL } from "@/lib/programme/config";

/**
 * A menu item is a dashboard page (`href`), a link out to another app (`external`, opens in a new tab), or neither:
 * a placeholder for a module that is not built yet. `group` is where it is listed: "Pages" are the header tabs, "Operations & admin" the side menu.
 */
export interface NavItem { screen: Screen; name: string; purpose: string; group: string; href?: string; external?: string }

export const NAV: readonly NavItem[] = [
  { href: "/overview", screen: "overview", name: "Overview", purpose: "Where we stand", group: "Pages" },
  { href: "/villages", screen: "villages", name: "Villages", purpose: "Camps and coverage", group: "Pages" },
  { href: "/screening", screen: "screening", name: "Screening", purpose: "Who was screened, who was not", group: "Pages" },
  { href: "/needs-action", screen: "needs-action", name: "Needs action", purpose: "Who to follow up today", group: "Pages" },
  { href: "/cascade", screen: "cascade", name: "Cascade analysis", purpose: "Benchmarks & breakdowns", group: "Pages" },
  { href: "/fcsds", screen: "fcsds", name: "FCSDS report", purpose: "Monthly reporting tool", group: "Pages" },
  { href: "/beneficiaries", screen: "beneficiaries", name: "Beneficiaries", purpose: "Search & full profile", group: "Pages" },
  { href: "/teams-data", screen: "teams-data", name: "Teams & data", purpose: "Freshness & user admin", group: "Pages" },
  { href: "/assistant", screen: "assistant", name: "Ask the Assistant", purpose: "Quick answers from the data", group: "Assistant" },
  { screen: "inventory", name: "Inventory", purpose: "Coming soon", group: "Operations & admin" },
  { screen: "micro-planning", name: "Micro Planning", purpose: "Coming soon", group: "Operations & admin" },
  { screen: "fleet", name: "Fleet", purpose: "Camp laptop fleet", external: FLEET_URL, group: "Operations & admin" },
  { screen: "admin", name: "Admin & masters", purpose: "Coming soon", group: "Operations & admin" },
];

/** A static export serves pages with a trailing slash (/overview/); the menu list has none. */
const bare = (pathname: string) => pathname.replace(/\/+$/, "");

export const isActive = (item: NavItem, pathname: string) => item.href !== undefined && bare(pathname) === item.href;
