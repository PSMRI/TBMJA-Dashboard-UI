import type { BeneficiariesData } from "@/types/beneficiaries";
import type { Filters } from "@/types/filters";
import type { Scope } from "@/types/session";
import { deriveBeneficiaries } from "@/lib/data/deriveBeneficiaries";
import { mockDelay } from "./client";

/**
 * Today: derives a page of the list locally.
 * Later: build brief section 12.2, items 9-10 — server-side search, paging and
 * filter chips. Masking is the SERVER's job in production: an unmasked name
 * must never reach the browser (brief section 8.2).
 */
export function fetchBeneficiariesData(filters: Filters, scope: Scope): Promise<BeneficiariesData> {
  return mockDelay(deriveBeneficiaries(filters, scope));
}
