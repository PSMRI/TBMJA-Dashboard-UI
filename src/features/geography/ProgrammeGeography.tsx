"use client";

import { GeographyPanel } from "./GeographyPanel";
import { useProgrammeGeography, type SampleReach } from "./useProgrammeGeography";

export function ProgrammeGeography({ sample, onVillagesClick }: { sample: SampleReach; onVillagesClick?: () => void }) {
  return <GeographyPanel {...useProgrammeGeography(sample)} onVillagesClick={onVillagesClick} />;
}
