// Signed-in sessions for tests: the shape the login adapter produces, with no live service behind them.
export const TEST_SESSIONS = [
  { userId: "u-national", name: "National Admin", role: "NATIONAL_ADMIN", scopeLabel: "National Admin · All states", scope: { level: "national" } },
  { userId: "u-state", name: "State Admin", role: "STATE_ADMIN", scopeLabel: "State Admin · Maharashtra", scope: { level: "state", state: "5" } },
  { userId: "u-district", name: "District Admin", role: "DISTRICT_ADMIN", scopeLabel: "District Admin · Nandurbar", scope: { level: "district", state: "5", district: "151" } },
];
export const TEST_SESSION = TEST_SESSIONS[2];
