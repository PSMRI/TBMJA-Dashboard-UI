"use client";

import { FilterBar } from "@/components/layout/FilterBar";
import { useProgrammeFilters } from "./useProgrammeFilters";

export function ProgrammeFilters() {
  return <FilterBar {...useProgrammeFilters()} />;
}
