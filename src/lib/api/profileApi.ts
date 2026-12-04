import type { BeneficiaryProfile } from "@/types/beneficiary";
import type { Filters } from "@/types/filters";
import type { Scope } from "@/types/session";
import { deriveProfile } from "@/lib/data/deriveProfile";
import { mockDelay } from "./client";

/**
 * Today: derives the record locally, inside the caller's scope.
 * Later: build brief section 12.2, items 10-11. Two things must move server
 * side at integration: masking (an unmasked name must never reach the browser)
 * and the object-level access check, so a user cannot open a record outside
 * their scope by guessing an id.
 */
export function fetchProfile(
  id: string,
  filters: Filters,
  scope: Scope
): Promise<BeneficiaryProfile | null> {
  return mockDelay(deriveProfile(id, filters, scope));
}
