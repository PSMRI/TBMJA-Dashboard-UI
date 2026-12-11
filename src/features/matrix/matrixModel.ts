import type { ScreenedMatrixData, UnscreenedData } from "@/lib/api/contracts/dashboard";
import type { MatrixData } from "@/types/matrix";

export function matrixModel(matrix: ScreenedMatrixData, unscreened: UnscreenedData, scopeLabel: string): MatrixData {
  const sum = (group: "sex" | "age") => matrix.rows.filter((row) => row.group === group).reduce((n, row) => n + row.screened, 0);
  const pregnant = matrix.rows.find((row) => row.id === "PW")?.screened ?? 0;
  const female = matrix.rows.find((row) => row.id === "F")?.screened ?? 0;
  const group = (label: string, count: number) => ({ label, count, pct: unscreened.total > 0 ? count / unscreened.total * 100 : 0 });
  return {
    scopeLabel, rows: matrix.rows, total: matrix.total,
    unscreened: {
      total: unscreened.total,
      groups: [
        group("Male", unscreened.male), group("Female", unscreened.female),
        group("Pregnant women", unscreened.pregnant), group("Children aged 15 or below", unscreened.children15),
        ...(unscreened.trans ? [group("Transgender", unscreened.trans)] : []),
        ...(unscreened.unknown ? [group("Sex not recorded", unscreened.unknown)] : []),
        ...(unscreened.noId ? [group("Identity not recorded", unscreened.noId)] : []),
      ],
      reasons: unscreened.reasons.map((reason) => group(reason.label, reason.count)),
      note: unscreened.note,
    },
    checks: [
      { label: "Sex rows reconcile to the total", passed: sum("sex") === matrix.total.screened, detail: `${sum("sex")} vs ${matrix.total.screened}` },
      { label: "Age rows reconcile to the total", passed: sum("age") === matrix.total.screened, detail: `${sum("age")} vs ${matrix.total.screened}` },
      { label: "Pregnant women are within the female row", passed: pregnant <= female, detail: `${pregnant} of ${female} women` },
      { label: "Screened never exceeds enumerated", passed: matrix.total.screened <= unscreened.enumerated, detail: `${matrix.total.screened} of ${unscreened.enumerated}` },
      ...(matrix.total.screened !== unscreened.reached ? [{ label: "Matrix matches screened population", passed: false, detail: `${matrix.total.screened} vs ${unscreened.reached}` }] : []),
    ],
  };
}
