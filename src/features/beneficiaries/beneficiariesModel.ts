import type { BeneficiaryListData } from "@/lib/api/contracts/beneficiaries";
import { statusTone } from "@/lib/programme/statusTone";
import type { BeneficiariesData } from "@/types/beneficiaries";

export { statusTone };

const MISSING = "—";

/** "2026-11-25" → "25 Nov", independent of the browser's time zone. */
function dayMonth(value: string | null): string {
  if (!value) return MISSING;
  const date = new Date(/^\d{4}-\d{2}-\d{2}/.test(value) ? `${value.slice(0, 10)}T00:00:00Z` : value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
}

/** The API list as the original Beneficiaries screen shows it. Columns the API lacks read "—". */
export function beneficiariesModel(list: BeneficiaryListData): BeneficiariesData {
  return {
    total: list.total ?? list.rows.length,
    chips: list.chips,
    rows: list.rows.map((row) => ({
      beneficiaryId: row.id, maskedName: row.name, age: row.age, sex: row.sex, village: row.village,
      tu: row.tu ?? MISSING, blockTeam: row.blockTeam ?? MISSING, workupDate: dayMonth(row.workupDate),
      screeningResult: row.screeningResult ?? MISSING, status: row.status, statusTone: statusTone(row.status),
    })),
  };
}
