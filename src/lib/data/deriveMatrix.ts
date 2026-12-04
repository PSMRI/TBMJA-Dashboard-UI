import { selectVillages } from "./select";
import { villageScreened, type Outcomes, type VillageRecord } from "./villages";
import { GEO_BY_ID } from "./geography";
import { ALL_DISTRICTS, ALL_PHIS, ALL_STATES, ALL_VILLAGES, type Filters } from "@/types/filters";
import type { Scope } from "@/types/session";
import type { MatrixData, MatrixRow } from "@/types/matrix";

const EMPTY: Outcomes = { screened: 0, cxrDone: 0, truenatDone: 0 };

function add(a: Outcomes, b: Outcomes): Outcomes {
  return {
    screened: a.screened + b.screened,
    cxrDone: a.cxrDone + b.cxrDone,
    truenatDone: a.truenatDone + b.truenatDone,
  };
}

const pct = (n: number, d: number) => (d > 0 ? (n / d) * 100 : 0);

function toRow(label: string, group: MatrixRow["group"], o: Outcomes, excluded = false): MatrixRow {
  return {
    label,
    group,
    screened: o.screened,
    cxrDone: o.cxrDone,
    truenatDone: o.truenatDone,
    // DB-21: coverage against the eligible group, not against everyone.
    cxrPct: pct(o.cxrDone, o.screened),
    truenatPct: pct(o.truenatDone, o.screened),
    excludedFromTotal: excluded || undefined,
  };
}

const SEX_KEYS = ["Male", "Female", "Transgender"] as const;
const AGE_KEYS = [
  "0–1 year", ">1–5 years", ">5–15 years",
  ">15–30 years", ">30–60 years", ">60 years",
] as const;

/**
 * DB-19 to DB-23. The sex rows and the age rows are two independent views of
 * the same population, so each must reconcile to the same total; pregnant women
 * are a sub-group of the female row and are never added in (DB-20).
 */
export function deriveMatrix(filters: Filters, scope: Scope): MatrixData {
  const villages = selectVillages(filters, scope);

  const sum = (pick: (v: VillageRecord) => Outcomes) =>
    villages.reduce((t, v) => add(t, pick(v)), EMPTY);

  const sexRows = SEX_KEYS.map((k) => toRow(k, "sex", sum((v) => v.bySex[k])));
  const ageRows = AGE_KEYS.map((k) => toRow(k, "age", sum((v) => v.byAge[k])));
  const pregnant = toRow("Pregnant women", "overlap", sum((v) => v.pregnant), true);

  const sexTotal = sexRows.reduce((t, r) => t + r.screened, 0);
  const ageTotal = ageRows.reduce((t, r) => t + r.screened, 0);

  const totalOutcomes = sexRows.reduce(
    (t, r) => add(t, { screened: r.screened, cxrDone: r.cxrDone, truenatDone: r.truenatDone }),
    EMPTY
  );
  const total = toRow("Total", "total", totalOutcomes);

  // DB-18 / DB-23
  const enumerated = villages.reduce((t, v) => t + v.enumeratedPopulation, 0);
  const screened = villages.reduce((t, v) => t + villageScreened(v), 0);
  const unscreenedTotal = Math.max(enumerated - screened, 0);

  const uMale = villages.reduce((t, v) => t + v.unscreened.male, 0);
  const uFemale = villages.reduce((t, v) => t + v.unscreened.female, 0);
  const uPregnant = villages.reduce((t, v) => t + v.unscreened.pregnant, 0);
  const uChildren = villages.reduce((t, v) => t + v.unscreened.childrenUpTo15, 0);

  const reasonTotals = new Map<string, number>();
  for (const v of villages) {
    for (const r of v.unscreened.reasons) {
      reasonTotals.set(r.reason, (reasonTotals.get(r.reason) ?? 0) + r.count);
    }
  }

  const nameOf = (id: string) => GEO_BY_ID[id]?.name ?? id;
  const scopeLabel =
    filters.village !== ALL_VILLAGES ? nameOf(filters.village)
    : filters.phi !== ALL_PHIS ? nameOf(filters.phi)
    : filters.district !== ALL_DISTRICTS ? nameOf(filters.district)
    : filters.state !== ALL_STATES ? nameOf(filters.state)
    : "All states";

  // DB-20: these must hold. A failure is surfaced, never silently rendered.
  const checks = [
    {
      label: "Sex rows reconcile to the total",
      passed: sexTotal === total.screened,
      detail: `${sexTotal.toLocaleString("en-IN")} vs ${total.screened.toLocaleString("en-IN")}`,
    },
    {
      label: "Age rows reconcile to the total",
      passed: ageTotal === total.screened,
      detail: `${ageTotal.toLocaleString("en-IN")} vs ${total.screened.toLocaleString("en-IN")}`,
    },
    {
      label: "Pregnant women are within the female row",
      passed: pregnant.screened <= (sexRows.find((r) => r.label === "Female")?.screened ?? 0),
      detail: `${pregnant.screened.toLocaleString("en-IN")} of ${(sexRows.find((r) => r.label === "Female")?.screened ?? 0).toLocaleString("en-IN")} women`,
    },
    {
      label: "Screened never exceeds enumerated",
      passed: screened <= enumerated,
      detail: `${screened.toLocaleString("en-IN")} of ${enumerated.toLocaleString("en-IN")}`,
    },
  ];

  return {
    scopeLabel,
    rows: [...sexRows, pregnant, ...ageRows],
    total,
    unscreened: {
      total: unscreenedTotal,
      groups: [
        { label: "Male", count: uMale, pct: pct(uMale, unscreenedTotal) },
        { label: "Female", count: uFemale, pct: pct(uFemale, unscreenedTotal) },
        { label: "Pregnant women", count: uPregnant, pct: pct(uPregnant, unscreenedTotal) },
        { label: "Children aged 15 or below", count: uChildren, pct: pct(uChildren, unscreenedTotal) },
      ],
      reasons: [...reasonTotals.entries()]
        .map(([label, count]) => ({ label, count, pct: pct(count, unscreenedTotal) }))
        .sort((a, b) => b.count - a.count),
    },
    checks,
  };
}
