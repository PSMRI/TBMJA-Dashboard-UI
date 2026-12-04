import { VILLAGES, type GeoNode } from "./geography";

/**
 * Village-level base records. FR-1 needs camp summary, the screened matrix and
 * the unscreened breakdown per village (DB-11 to DB-23), so the dataset lives
 * at village level and every higher level is a roll-up of it.
 *
 * Everything is generated deterministically from the village id, so the same
 * village always produces the same figures and server and client agree.
 */

export const CAMP_STATUSES = ["Planned", "Ongoing", "Conducted", "Postponed", "Not conducted"] as const;
export type CampStatus = (typeof CAMP_STATUSES)[number];

export const NOT_CONDUCTED_REASONS = [
  "Local festival – community unavailable",
  "Heavy rain – road access cut off",
  "X-ray device breakdown",
  "Gram Panchayat election – model code of conduct",
  "Community mobilisation incomplete",
];

export const POSTPONED_REASONS = [
  "Truenat chips awaited from district store",
  "Camp team redeployed to mop-up round",
  "Village fair on planned dates",
];

export const UNSCREENED_REASONS = [
  "Away for work / absent",
  "Seasonal migration",
  "Refused screening",
  "House locked",
];

/** One demographic group's screening outcomes (DB-19 columns). */
export interface Outcomes {
  screened: number;
  cxrDone: number;
  truenatDone: number;
}

export interface VillageRecord extends GeoNode {
  status: CampStatus;
  /** Mandatory when Not conducted or Postponed (DB-11). */
  reason?: string;
  households: number;
  estimatedPopulation: number;
  enumeratedPopulation: number;
  campStart: string | null;
  campEnd: string | null;
  estimatedCampDays: number;
  actualCampDays: number;
  mopUpRequired: boolean;

  /** Sex rows — these sum exactly to the village total (DB-20). */
  bySex: { Male: Outcomes; Female: Outcomes; Transgender: Outcomes };
  /** Age rows — these also sum exactly to the same total (DB-20). */
  byAge: {
    "0–1 year": Outcomes;
    ">1–5 years": Outcomes;
    ">5–15 years": Outcomes;
    ">15–30 years": Outcomes;
    ">30–60 years": Outcomes;
    ">60 years": Outcomes;
  };
  /** Overlapping sub-group: shown separately, never added to the total (DB-20). */
  pregnant: Outcomes;

  unscreened: {
    male: number;
    female: number;
    pregnant: number;
    childrenUpTo15: number;
    reasons: { reason: string; count: number }[];
  };
}

/** Deterministic hash -> 0..1, so a village's figures never change between renders. */
function rand(seed: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const int = (r: () => number, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));

/**
 * Splits a total across weights so the parts sum back EXACTLY — the last part
 * absorbs the rounding remainder. DB-20 requires the rows to reconcile, so this
 * can never be left to independent rounding.
 */
function split(total: number, weights: number[]): number[] {
  const sum = weights.reduce((a, b) => a + b, 0);
  const out: number[] = [];
  let acc = 0;
  weights.forEach((w, i) => {
    const v = i === weights.length - 1 ? total - acc : Math.round((total * w) / sum);
    out.push(Math.max(v, 0));
    acc += out[i];
  });
  return out;
}

const DAY = 86400000;
const CYCLE_START = Date.UTC(2026, 9, 1); // 1 Oct 2026

function dateLabel(ms: number): string {
  const d = new Date(ms);
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
}

/**
 * Per-group multipliers on the village's base rates. Coverage is not uniform
 * across demographics in a real camp: infants are rarely X-rayed, children
 * under 15 much less often, and X-ray is deferred in pregnancy, which the
 * reason list already reflects ("Pregnant – X-ray deferred"). Applying one flat
 * rate to every row makes the matrix look plausible while telling the reader
 * nothing, so each group carries its own modifier.
 */
const GROUP_MODIFIERS: Record<string, { cxr: number; truenat: number }> = {
  Male: { cxr: 1.03, truenat: 1.06 },
  Female: { cxr: 0.98, truenat: 0.95 },
  Transgender: { cxr: 0.95, truenat: 1.0 },
  "Pregnant women": { cxr: 0.06, truenat: 0.82 },
  "0–1 year": { cxr: 0.04, truenat: 0.35 },
  ">1–5 years": { cxr: 0.12, truenat: 0.48 },
  ">5–15 years": { cxr: 0.62, truenat: 0.72 },
  ">15–30 years": { cxr: 1.05, truenat: 1.02 },
  ">30–60 years": { cxr: 1.08, truenat: 1.12 },
  ">60 years": { cxr: 1.02, truenat: 1.24 },
};

function outcomes(
  group: string,
  screened: number,
  cxrRate: number,
  truenatOfPresumptive: number,
  presumptiveRate: number
): Outcomes {
  const mod = GROUP_MODIFIERS[group] ?? { cxr: 1, truenat: 1 };
  const cxrDone = Math.min(Math.round(screened * cxrRate * mod.cxr), screened);
  const presumptive = Math.round(screened * presumptiveRate * mod.truenat);
  return {
    screened,
    cxrDone,
    truenatDone: Math.min(Math.round(presumptive * truenatOfPresumptive), screened),
  };
}

function build(village: GeoNode): VillageRecord {
  const r = rand(village.id);

  // Status mix across the 96 villages, roughly matching the prototype's counts.
  const roll = r();
  const status: CampStatus =
    roll < 0.57 ? "Conducted" :
    roll < 0.66 ? "Ongoing" :
    roll < 0.88 ? "Planned" :
    roll < 0.93 ? "Postponed" : "Not conducted";

  const reason =
    status === "Not conducted" ? NOT_CONDUCTED_REASONS[int(r, 0, NOT_CONDUCTED_REASONS.length - 1)] :
    status === "Postponed" ? POSTPONED_REASONS[int(r, 0, POSTPONED_REASONS.length - 1)] :
    undefined;

  const households = int(r, 180, 620);
  const estimatedPopulation = Math.round(households * (4.2 + r() * 1.1));
  // Enumeration never quite reaches the projection.
  const enumeratedPopulation = Math.round(estimatedPopulation * (0.88 + r() * 0.1));

  const estimatedCampDays = int(r, 3, 6);
  const started = status === "Conducted" || status === "Ongoing";
  const actualCampDays = status === "Conducted" ? estimatedCampDays + int(r, -1, 2)
                        : status === "Ongoing" ? Math.max(1, estimatedCampDays - int(r, 1, 3))
                        : 0;

  const startOffset = int(r, 0, 48);
  const campStart = started ? dateLabel(CYCLE_START + startOffset * DAY) : null;
  const campEnd = status === "Conducted" ? dateLabel(CYCLE_START + (startOffset + actualCampDays) * DAY) : null;

  // Coverage of the enumerated population, zero where no camp has run.
  const coverage = status === "Conducted" ? 0.78 + r() * 0.17
                 : status === "Ongoing" ? 0.3 + r() * 0.3
                 : 0;
  const totalScreened = Math.round(enumeratedPopulation * coverage);

  const cxrRate = 0.82 + r() * 0.12;
  const presumptiveRate = 0.08 + r() * 0.04;
  const truenatRate = 0.88 + r() * 0.1;

  // Sex and age splits are computed from the SAME total, so both reconcile.
  const [male, female, transgender] = split(totalScreened, [49, 50, 1]);
  const ageParts = split(totalScreened, [4, 11, 18, 26, 29, 12]);

  const mk = (group: string, n: number) =>
    outcomes(group, n, cxrRate, truenatRate, presumptiveRate);

  const unscreenedTotal = Math.max(enumeratedPopulation - totalScreened, 0);
  const [uMale, uFemale, uChildren] = split(unscreenedTotal, [46, 42, 12]);
  const reasonCounts = split(unscreenedTotal, [38, 24, 22, 16]);

  return {
    ...village,
    status,
    reason,
    households,
    estimatedPopulation,
    enumeratedPopulation,
    campStart,
    campEnd,
    estimatedCampDays,
    actualCampDays,
    mopUpRequired: status === "Conducted" && coverage < 0.85,

    bySex: {
      Male: mk("Male", male),
      Female: mk("Female", female),
      Transgender: mk("Transgender", transgender),
    },
    byAge: {
      "0–1 year": mk("0–1 year", ageParts[0]),
      ">1–5 years": mk(">1–5 years", ageParts[1]),
      ">5–15 years": mk(">5–15 years", ageParts[2]),
      ">15–30 years": mk(">15–30 years", ageParts[3]),
      ">30–60 years": mk(">30–60 years", ageParts[4]),
      ">60 years": mk(">60 years", ageParts[5]),
    },
    // Pregnant women are a subset of the female row, never added to the total.
    pregnant: mk("Pregnant women", Math.round(female * (0.04 + r() * 0.02))),

    unscreened: {
      male: uMale,
      female: uFemale,
      pregnant: Math.round(uFemale * 0.05),
      childrenUpTo15: uChildren,
      reasons: UNSCREENED_REASONS.map((reason, i) => ({ reason, count: reasonCounts[i] })),
    },
  };
}

export const VILLAGE_RECORDS: VillageRecord[] = VILLAGES.map(build);

/** Total screened for a village, from the sex rows (they reconcile with age). */
export function villageScreened(v: VillageRecord): number {
  return v.bySex.Male.screened + v.bySex.Female.screened + v.bySex.Transgender.screened;
}
