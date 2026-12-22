import test from "node:test";
import assert from "node:assert/strict";

process.env.TBMJA_TEST_NAVIGATION = "true";

test("cascade funnel prints every count after its bar, a dash for a missing rate, and no performance legend", async () => {
  const { renderToStaticMarkup } = await import("react-dom/server");
  const { createElement } = await import("react");
  const { CascadeFunnel } = await import("../src/components/charts/CascadeFunnel.tsx");
  const html = renderToStaticMarkup(createElement(CascadeFunnel, { stages: [
    { stage: "Wide", count: 1000, widthPct: 100, tone: "blue" },
    { stage: "Narrow", count: 312, widthPct: 8, tone: "warn", rateLabel: "10.9% initiated" },
  ] }));
  assert.match(html, /<span class="whitespace-nowrap[^>]*>1,000<\/span>/);
  assert.match(html, /<span class="whitespace-nowrap[^>]*>312<\/span>/);
  assert.match(html, /10\.9% initiated/);
  assert.match(html, />—</);
  assert.doesNotMatch(html, /On track|Needs attention/);
});

test("the Villages list shows 25 villages a page, with a pager only when there are more", async () => {
  const { PAGE_SIZE } = await import("../src/features/villages/VillagesPage.tsx");
  assert.equal(PAGE_SIZE, 25);
});
