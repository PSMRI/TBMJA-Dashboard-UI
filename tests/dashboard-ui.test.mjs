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

test("cascade funnel prints the count beside a bar too short to hold it, and a dash for a missing rate", async () => {
  const { renderToStaticMarkup } = await import("react-dom/server");
  const { createElement } = await import("react");
  const { CascadeFunnel } = await import("../src/components/charts/CascadeFunnel.tsx");
  const html = renderToStaticMarkup(createElement(CascadeFunnel, { stages: [
    { stage: "Wide", count: 1000, widthPct: 100, tone: "blue" },
    { stage: "Narrow", count: 312, widthPct: 8, tone: "warn", rateLabel: "10.9% initiated" },
  ] }));
  assert.match(html, /px-2\.5">312<\/span><\/div>|<\/div><span[^>]*>312<\/span>/);
  assert.match(html, /10\.9% initiated/);
  assert.match(html, />—</);
  assert.match(html, /Needs attention/);
});
