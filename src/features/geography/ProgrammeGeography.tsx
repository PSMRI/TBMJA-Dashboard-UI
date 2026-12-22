"use client";

import { GeographyPanel } from "./GeographyPanel";
import { useProgrammeGeography, type ReachInput } from "./useProgrammeGeography";

export function ProgrammeGeography({ overview, onVillagesClick }: { overview: ReachInput; onVillagesClick?: () => void }) {
  return <GeographyPanel {...useProgrammeGeography(overview)} onVillagesClick={onVillagesClick} />;
}
