import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

process.env.TBMJA_TEST_NAVIGATION = "true";
process.env.NEXT_PUBLIC_API_BASE_URL = "";
process.env.NEXT_PUBLIC_FILTERS_SOURCE = "demo";
process.env.NEXT_PUBLIC_DASHBOARD_SOURCE = "demo";
process.env.NEXT_PUBLIC_CAMPS_SOURCE = "demo";
process.env.NEXT_PUBLIC_LIVE_OUTCOMES_ENABLED = "false";

const { renderScreen } = await import("./support/dashboard-render.mjs");
const { OverviewPage } = await import("../src/features/overview/OverviewPage.tsx");
const { VillagesPage } = await import("../src/features/villages/VillagesPage.tsx");
const { MatrixPage } = await import("../src/features/matrix/MatrixPage.tsx");
const { FcsdsPage } = await import("../src/features/fcsds/FcsdsPage.tsx");
const components = { overview: OverviewPage, villages: VillagesPage, "village-summary": VillagesPage, matrix: MatrixPage, fcsds: FcsdsPage };
const fixtures = JSON.parse(readFileSync(new URL("./fixtures/dashboard-ui.json", import.meta.url), "utf8"));

for (const fixture of fixtures) {
  test(`${fixture.name} preserves its pre-integration markup in demo mode`, () => {
    assert.equal(renderScreen(components[fixture.name], fixture.state), fixture.html);
  });
}
