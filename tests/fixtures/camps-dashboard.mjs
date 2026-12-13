// Contract fixtures reconstructed from the visible report fields, not live responses.
// The report truncates camps/indicators/matrix/analysis; these arrays are deliberately partial.
export const period = { from: "2026-09-01", to: "2026-11-30" };
export const outcomes = {
  screened: 7970, cxr: 519, presumptive: 7931, abnormalXray: 2, sputum: 33, truenat: 33,
  tbDetected: 22, asymptomaticTb: 0, conf: 22, tbDx: 22, treated: 2, newRelapseTreated: 0,
  rif: 14, drtb: 8, drtbTreated: 0, cxrEligible: 7970, tnEligible: 7931,
};
export const camps = {
  period,
  summary: { total: 10, conducted: 10, ongoing: 0, villages: 8, teams: 4, people: 9847 },
  sync: { lastSyncAt: "2026-11-30T13:32:54", oldestTeamSyncAt: "2026-09-09T11:16:24", teamsNeverSynced: 0, staleCamps: 4 },
  camps: [{
    id: "403-6677", startDate: "2026-10-29", endDate: "2026-11-30", days: 12, people: 56,
    status: "CONDUCTED", statusLabel: "Conducted", stateId: 5, districtId: 151, tuId: 1352,
    facilityId: 165126, villageId: 6677, teamId: 403, stateName: "Karnataka", districtName: "Raichur",
    tuName: "DEODURGA 1", facilityName: "AMRUTHA CHILD CARE CENTRE", villageName: "Advi Khanapur", teamName: "Van 1",
    sync: { teamLastSyncAt: "2026-11-30T13:32:54" },
  }],
};
export const villageSummary = {
  village: {
    villageId: 6677, villageName: "Advi Khanapur", facilityId: 165126, facilityName: "AMRUTHA CHILD CARE CENTRE",
    tuId: 1352, tuName: "DEODURGA 1", districtId: 151, districtName: "Raichur", stateId: 5, stateName: "Karnataka",
  },
  period,
  camp: {
    status: "CONDUCTED", statusLabel: "Conducted", startDate: "2026-09-01", endDate: "2026-11-30",
    actualDays: 70, estimatedDays: null, reasonNotConducted: null, peopleSeen: 4973,
    teams: [{ id: 403, name: "Van 1" }, { id: 409, name: "Bagidora Van2" }],
  },
  households: 23, population: { estimated: null, enumerated: 5065, screened: 4042, unscreened: 1023 },
};
export const indicators = {
  period, people: 7972, reportingAsOf: null,
  indicators: [
    { code: "1.0", name: "Number of people screened for TB", value: 7970, available: true },
    { code: "1.1", name: "Number of people screened with CXR", value: 519, available: true },
    { code: "1.4", name: "Number of people with presumptive TB received diagnostic testing", value: 33, available: true },
    { code: "2.0", name: "Number of people detected with TB", value: 22, available: true },
  ],
};
export const matrix = { matrix: [
  { k: "M", l: "Male", grp: "By sex", scr: 4251, cxr: 265, tn: 23, cxrEligible: 4250, tnEligible: 4225, cxrPct: 6.2, tnPct: 0.5 },
  { k: "F", l: "Female", grp: "By sex", scr: 3721, cxr: 254, tn: 10, cxrEligible: 3713, tnEligible: 3708, cxrPct: 6.8, tnPct: 0.3 },
  { k: "T", l: "Transgender", grp: "By sex", scr: 0, cxr: 0, tn: 0, cxrEligible: 0, tnEligible: 0, cxrPct: null, tnPct: null },
  { k: "PW", l: "Pregnant women", grp: "By sex", sub: true, scr: 6, cxr: 0, tn: 1, cxrEligible: 0, tnEligible: 6, cxrPct: null, tnPct: 16.7 },
] };
export const unscreened = {
  enumerated: 10184, reached: 7970, total: 2214, male: 1194, female: 1020, trans: 0, unknown: 0,
  noId: 0, pregnant: 0, children15: 106, reasons: [], note: "Not recorded in AMRIT",
};
export const registrations = { total: 9874, screened: 9832, pending: 42, days: 74, latest: "2026-11-30", districts: 1, teams: 5, rows: [] };
export const households = { total: 1895, days: 74, latest: "2026-11-30", villages: 14, teams: 4, rows: [] };
export const coverage = { registrations, households };
export const weekly = { weekly: [{ d: "2026-09-01", main: 818 }, { d: "2026-09-07", main: 849 }], svg: "<svg onload='unsafe()'/>" };
export const analysis = { pies: [
  { id: "cover", title: "Screening coverage", sub: "Registered = screened + pending", slices: [
    { l: "Screened", n: 7970, tone: "good" }, { l: "Pending screening", n: 2214, tone: "warn" },
  ] },
  { id: "path", title: "Diagnostic pathway", sub: "Exclusive stage among screened people", slices: [
    { l: "Screened only", n: 1856, tone: "accent" }, { l: "X-ray only", n: 6084, tone: "info" },
    { l: "Truenat, not TB", n: 11, tone: "warn" }, { l: "TB detected", n: 25, tone: "crit" },
  ] },
] };
export const followup = {
  lists: [
    { key: "noSputum", label: "Presumptive TB, sputum not collected", count: 104, rule: "Presumptive TB (1.2) with no record of a sputum sample: sputum collected, a sputum submission or collection date, or a sputum / Truenat result.", listOutcome: "noSputum" },
    { key: "noCxr", label: "Presumptive TB, chest X-ray not done", count: 624, rule: "Presumptive TB (1.2) with no record of a chest X-ray: X-ray done or an X-ray result.", listOutcome: "noCxr" },
    { key: "noNaat", label: "Sputum collected, NAAT result not recorded", count: 2847, rule: "People with a record of a sputum sample but no sputum / Truenat (NAAT) result.", listOutcome: "noNaat" },
    { key: "noDrtbTx", label: "RR/MDR-TB not started on DR-TB treatment", count: 1612, rule: "RR/MDR-TB diagnosed (4.1) with no treatment start date: 4.1 less 5.0.", listOutcome: "noDrtbTx" },
  ],
  reportingAsOf: "2026-12-10 17:01:00",
};
