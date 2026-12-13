import type { BeneficiaryChip, BeneficiaryListData, BeneficiaryListRow } from "../contracts/beneficiaries";
import { count, identifier, list, optionalCount, optionalText, record, text } from "./validation";

const sex = (value: unknown): BeneficiaryListRow["sex"] =>
  typeof value !== "string" ? null : /^f/i.test(value) ? "Female" : /^m/i.test(value) ? "Male" : null;

/** Only people and the columns the API really sends; every extra column is optional. */
export function parseBeneficiaries(raw: unknown): BeneficiaryListData {
  const data = record(raw, "beneficiaries");
  const ids = new Set<string>();
  const rows = list(data.rows, "beneficiaries.rows").map((value): BeneficiaryListRow => {
    const row = record(value, "beneficiary");
    const id = identifier(row.id, "beneficiary.id");
    if (!id) throw new Error("Invalid API response: beneficiary needs an ID.");
    if (ids.has(id)) throw new Error("Invalid API response: duplicate beneficiary ID.");
    ids.add(id);
    return {
      id, name: optionalText(row.name) ?? "—", age: optionalCount(row.age), sex: sex(row.sex),
      village: text(row.village, "beneficiary.village"),
      // `tbUnit` and `screeningDate` are the API's names; `tu` and `workupDate` were the earlier ones.
      tu: optionalText(row.tbUnit) ?? optionalText(row.tu), blockTeam: optionalText(row.blockTeam),
      workupDate: optionalText(row.screeningDate) ?? optionalText(row.workupDate), screeningResult: optionalText(row.screeningResult),
      status: optionalText(row.status) ?? "—",
    };
  });
  const chips = (Array.isArray(data.chips) ? data.chips : []).flatMap((value): BeneficiaryChip[] => {
    const chip = value && typeof value === "object" ? value as Record<string, unknown> : {};
    const id = identifier(chip.id, "chip.id"), label = optionalText(chip.label), n = optionalCount(chip.count);
    return id && label && n !== null ? [{ id, label, count: n }] : [];
  });
  return {
    rows, chips, total: optionalCount(data.total), pages: optionalCount(data.pages),
    page: count(optionalCount(data.page) ?? 0, "page"),
  };
}
