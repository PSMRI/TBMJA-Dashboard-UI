import { chromium } from "playwright";
const TABS = ["/overview", "/needs-action", "/cascade", "/fcsds", "/beneficiaries", "/teams-data"];
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const issues = [];

await p.goto("http://localhost:3101/login", { waitUntil: "networkidle" });

// login page: inputs must be labelled
const unlabelled = await p.evaluate(() =>
  [...document.querySelectorAll("input")].filter(i =>
    !i.closest("label") && !i.getAttribute("aria-label") && !i.getAttribute("placeholder")).length);
if (unlabelled) issues.push(`login: ${unlabelled} unlabelled input(s)`);

await p.fill('input[placeholder="e.g. district.admin"]', "national.admin");
await p.fill('input[type="password"]', "Demo@123");
await p.click('button[type="submit"]');
await p.waitForURL("**/overview");
await p.waitForTimeout(1500);

for (const tab of TABS) {
  await p.click(`a[href="${tab}"]`);
  await p.waitForTimeout(1500);

  const r = await p.evaluate(() => {
    const out = {};
    // one h1/h2 structure present
    out.headings = document.querySelectorAll("h1,h2,h3").length;
    // buttons with no accessible name
    out.namelessButtons = [...document.querySelectorAll("button")]
      .filter(x => !(x.innerText || "").trim() && !x.getAttribute("aria-label") && !x.getAttribute("title")).length;
    // charts should carry a role/label for screen readers
    out.unlabelledCharts = [...document.querySelectorAll(".recharts-wrapper")]
      .filter(x => !x.closest('[role="img"]')).length;
    // tables should have header cells
    out.tablesNoHeaders = [...document.querySelectorAll("table")]
      .filter(t => t.querySelectorAll("th").length === 0).length;
    // selects labelled?
    out.namelessSelects = [...document.querySelectorAll("select")]
      .filter(s => !s.getAttribute("aria-label") && !s.closest("label") && !s.getAttribute("title")).length;
    return out;
  });

  if (r.namelessButtons) issues.push(`${tab}: ${r.namelessButtons} button(s) with no accessible name`);
  if (r.tablesNoHeaders) issues.push(`${tab}: ${r.tablesNoHeaders} table(s) without <th>`);
  if (r.namelessSelects) issues.push(`${tab}: ${r.namelessSelects} select(s) with no label`);
  console.log(`  ${tab.padEnd(16)} headings=${r.headings} charts-unlabelled=${r.unlabelledCharts} nameless-btn=${r.namelessButtons} tables-no-th=${r.tablesNoHeaders} selects-no-label=${r.namelessSelects}`);
}

// keyboard: can we tab to the first interactive control and see focus?
await p.keyboard.press("Tab");
const focusVisible = await p.evaluate(() => {
  const el = document.activeElement;
  if (!el || el === document.body) return null;
  const s = getComputedStyle(el);
  return { tag: el.tagName, outline: s.outlineStyle, ring: s.boxShadow !== "none" };
});
console.log("\n  first Tab lands on:", focusVisible ? `${focusVisible.tag} (outline=${focusVisible.outline})` : "nothing");

console.log("\n=== A11Y ISSUES ===");
console.log(issues.length ? issues.join("\n") : "(none)");
await b.close();
