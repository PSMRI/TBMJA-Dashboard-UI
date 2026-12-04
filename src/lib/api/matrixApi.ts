import type { MatrixData } from "@/types/matrix";
import type { Filters } from "@/types/filters";
import type { Scope } from "@/types/session";
import { deriveMatrix } from "@/lib/data/deriveMatrix";
import { mockDelay } from "./client";

/**
 * Today: derives the matrices locally.
 * Later: build brief section 12.2, item 15 — the 11-row matrix with its three
 * outcome columns, the overlap rule, and the recorded unscreened reasons.
 */
export function fetchMatrixData(filters: Filters, scope: Scope): Promise<MatrixData> {
  return mockDelay(deriveMatrix(filters, scope));
}
