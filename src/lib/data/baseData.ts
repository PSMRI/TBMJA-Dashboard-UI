/**
 * Per-district base records, read from the prototype's own
 * "State & district-wise cascade summary" table
 * (enumerated 5,59,671 · screened 4,87,538 · CXR 4,43,838 · presumptive 46,035 ·
 * sputum 43,242 · NAAT 42,449 · detected 2,467 · treated 2,144).
 *
 * Every Overview panel is DERIVED from these by filtering (see
 * deriveOverview.ts), so changing a filter or logging in with a narrower role
 * scope genuinely changes every number on screen, and "All states / This
 * quarter" reproduces the prototype exactly.
 *
 * When the real API arrives this file disappears: the fetchers call the
 * backend with the same filter object instead of deriving locally.
 */

export interface DistrictRecord {
  state: string;
  district: string;
  tus: string[];
  enumerated: number;
  screened: number;
  cxrDone: number;
  abnormalCxr: number;
  symptomatic: number;
  presumptive: number;
  sputumCollected: number;
  naatTested: number;
  dsConfirmed: number;
  drTb: number;
  clinical: number;
  treated: number;
  rifTested: number;
  /** DR-TB patients actually started on a DR-TB regimen (fewer than detected). */
  drTbTreated: number;
  fieldDays: number;
  households: number;
  villages: number;
  blockTeams: number;
  /** Open work items, campaign-wide (period filter does not hide these). */
  openDiagnosedNotTreated: number;
  openRrMdrNotStarted: number;
  openNaatPending: number;
  openFollowupOverdue: number;
}

export const DISTRICTS: DistrictRecord[] = [
  {
    state: "Chhattisgarh", district: "Bijapur",
    tus: ["Bijapur", "Bhairamgarh", "Bhopalpatnam", "Usoor"],
    enumerated: 65079, screened: 59365, cxrDone: 54785, abnormalCxr: 3599,
    symptomatic: 2970, presumptive: 5603, sputumCollected: 5263,
    naatTested: 5126, dsConfirmed: 233, drTb: 13, clinical: 73,
    treated: 277, rifTested: 230, drTbTreated: 10,
    fieldDays: 152, households: 14865, villages: 49, blockTeams: 4,
    openDiagnosedNotTreated: 48, openRrMdrNotStarted: 3,
    openNaatPending: 105, openFollowupOverdue: 26,
  },
  {
    state: "Chhattisgarh", district: "Narayanpur",
    tus: ["Narayanpur", "Benur", "Orchha", "Dhaudai"],
    enumerated: 61922, screened: 55976, cxrDone: 51466, abnormalCxr: 3409,
    symptomatic: 2901, presumptive: 5474, sputumCollected: 5142,
    naatTested: 5028, dsConfirmed: 199, drTb: 11, clinical: 62,
    treated: 242, rifTested: 196, drTbTreated: 9,
    fieldDays: 143, households: 14016, villages: 46, blockTeams: 4,
    openDiagnosedNotTreated: 41, openRrMdrNotStarted: 2,
    openNaatPending: 103, openFollowupOverdue: 23,
  },
  {
    state: "Chhattisgarh", district: "Sukma",
    tus: ["Chhindgarh", "Dornapal", "Konta", "Kerlapal"],
    enumerated: 63866, screened: 54788, cxrDone: 47803, abnormalCxr: 3082,
    symptomatic: 2723, presumptive: 5137, sputumCollected: 4825,
    naatTested: 4784, dsConfirmed: 197, drTb: 11, clinical: 62,
    treated: 241, rifTested: 194, drTbTreated: 9,
    fieldDays: 140, households: 13719, villages: 45, blockTeams: 4,
    openDiagnosedNotTreated: 40, openRrMdrNotStarted: 2,
    openNaatPending: 97, openFollowupOverdue: 23,
  },
  {
    state: "Jharkhand", district: "Simdega",
    tus: ["Simdega", "Bano", "Kolebira", "Thethaitangar"],
    enumerated: 64710, screened: 57552, cxrDone: 52634, abnormalCxr: 3410,
    symptomatic: 2784, presumptive: 5253, sputumCollected: 4934,
    naatTested: 4805, dsConfirmed: 201, drTb: 11, clinical: 63,
    treated: 230, rifTested: 198, drTbTreated: 9,
    fieldDays: 147, households: 14411, villages: 47, blockTeams: 4,
    openDiagnosedNotTreated: 41, openRrMdrNotStarted: 2,
    openNaatPending: 99, openFollowupOverdue: 22,
  },
  {
    state: "Jharkhand", district: "Khunti",
    tus: ["Khunti", "Arki", "Murhu", "Torpa"],
    enumerated: 61740, screened: 53450, cxrDone: 49047, abnormalCxr: 3153,
    symptomatic: 2690, presumptive: 5076, sputumCollected: 4768,
    naatTested: 4752, dsConfirmed: 214, drTb: 12, clinical: 67,
    treated: 253, rifTested: 211, drTbTreated: 9,
    fieldDays: 137, households: 13384, villages: 44, blockTeams: 4,
    openDiagnosedNotTreated: 44, openRrMdrNotStarted: 3,
    openNaatPending: 95, openFollowupOverdue: 24,
  },
  {
    state: "Jharkhand", district: "Gumla",
    tus: ["Gumla", "Bishunpur", "Chainpur", "Ghaghra"],
    enumerated: 61948, screened: 51690, cxrDone: 47831, abnormalCxr: 3103,
    symptomatic: 2671, presumptive: 5039, sputumCollected: 4733,
    naatTested: 4697, dsConfirmed: 195, drTb: 11, clinical: 61,
    treated: 236, rifTested: 192, drTbTreated: 8,
    fieldDays: 132, households: 12943, villages: 43, blockTeams: 4,
    openDiagnosedNotTreated: 40, openRrMdrNotStarted: 2,
    openNaatPending: 95, openFollowupOverdue: 22,
  },
  {
    state: "Odisha", district: "Koraput",
    tus: ["Koraput", "Dasmantpur", "Lakshmipur", "Nandapur"],
    enumerated: 62591, screened: 53502, cxrDone: 47184, abnormalCxr: 3056,
    symptomatic: 2706, presumptive: 5106, sputumCollected: 4796,
    naatTested: 4646, dsConfirmed: 193, drTb: 11, clinical: 60,
    treated: 225, rifTested: 190, drTbTreated: 8,
    fieldDays: 137, households: 13397, villages: 44, blockTeams: 4,
    openDiagnosedNotTreated: 39, openRrMdrNotStarted: 2,
    openNaatPending: 96, openFollowupOverdue: 21,
  },
  {
    state: "Odisha", district: "Malkangiri",
    tus: ["Malkangiri", "Kalimela", "Khairput", "Mathili"],
    enumerated: 58083, screened: 51507, cxrDone: 46677, abnormalCxr: 2999,
    symptomatic: 2496, presumptive: 4710, sputumCollected: 4424,
    naatTested: 4297, dsConfirmed: 183, drTb: 10, clinical: 57,
    treated: 215, rifTested: 180, drTbTreated: 8,
    fieldDays: 132, households: 12897, villages: 42, blockTeams: 4,
    openDiagnosedNotTreated: 37, openRrMdrNotStarted: 2,
    openNaatPending: 89, openFollowupOverdue: 20,
  },
  {
    state: "Odisha", district: "Kalahandi",
    tus: ["Bhawanipatna", "Lanjigarh", "Madanpur Rampur", "Thuamul Rampur"],
    enumerated: 59732, screened: 49708, cxrDone: 46411, abnormalCxr: 3023,
    symptomatic: 2458, presumptive: 4637, sputumCollected: 4357,
    naatTested: 4314, dsConfirmed: 186, drTb: 9, clinical: 62,
    treated: 225, rifTested: 186, drTbTreated: 8,
    fieldDays: 127, households: 12448, villages: 41, blockTeams: 4,
    openDiagnosedNotTreated: 38, openRrMdrNotStarted: 4,
    openNaatPending: 87, openFollowupOverdue: 23,
  },
];

/** Weekly national shape; derived panels scale this by the filtered share. */
export const WEEKLY_SHAPE = [
  { week: "Wk 1", screenedShare: 0.107, detectedShare: 0.114 },
  { week: "Wk 2", screenedShare: 0.119, detectedShare: 0.129 },
  { week: "Wk 3", screenedShare: 0.125, detectedShare: 0.107 },
  { week: "Wk 4", screenedShare: 0.121, detectedShare: 0.138 },
  { week: "Wk 5", screenedShare: 0.131, detectedShare: 0.149 },
  { week: "Wk 6", screenedShare: 0.146, detectedShare: 0.165 },
  { week: "Wk 7", screenedShare: 0.139, detectedShare: 0.198 },
];

/**
 * Multiplier applied to volume figures for the selected period. "This quarter"
 * and "Since launch" are the full dataset, which is what the prototype shows;
 * shorter periods show a proportional slice.
 */
export const PERIOD_FACTOR: Record<string, number> = {
  "Last 7 days": 0.14,
  "This month": 0.38,
  "This quarter": 1,
  "Since launch": 1,
};

/**
 * Q4 2026 targets from the FC-SDS monitoring workbook, as shown in the
 * prototype's "Q4 2026 vs FCSDS target" panel. `key` names the metric each
 * target is compared against in deriveOverview.
 */
export const FCSDS_TARGETS = [
  { id: "1.0", label: "screened for TB", key: "screened", target: 930000 },
  { id: "1.1", label: "screened with CXR", key: "cxrDone", target: 902100 },
  { id: "1.2", label: "with presumptive TB", key: "presumptive", target: 93000 },
  { id: "2.0", label: "detected with TB", key: "detected", target: 3720 },
  { id: "3.3", label: "All forms of TB cases started treatment", key: "treated", target: 3534 },
  { id: "4.0", label: "RIF resistance tested", key: "rifTested", target: 2474 },
] as const;

/** Day 56 of a 92-day quarter: an even pace would be here by today. */
export const QUARTER_DAYS_ELAPSED = 56;
export const QUARTER_DAYS_TOTAL = 92;
export const EXPECTED_TODAY_PCT = (QUARTER_DAYS_ELAPSED / QUARTER_DAYS_TOTAL) * 100;
