import { chromium } from "playwright";

const TABS = ["/overview", "/needs-action", "/cascade", "/fcsds", "/beneficiaries", "/teams-data"];
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
const problems = [];

async function login(p, user) {
  // networkidle, not domcontentloaded: the submit handler is client-side, so a
  // click before hydration silently does nothing and the navigation never comes.
  await p.goto("http://localhost:3101/login", { waitUntil: "networkidle" });
  await p.fill('input[placeholder="e.g. district.admin"]', user);
  await p.fill('input[type="password"]', "Demo@123");
  await p.click('button[type="submit"]');
  await p.waitForURL("**/overview");
  await p.waitForTimeout(1400);
}

console.log("=== widths ===");
for (const w of [1440, 1280, 1024]) {
  const p = await b.newPage({ viewport: { width: w, height: 900 } });
  const errs = [];
  p.on("pageerror", e => errs.push("PAGEERROR " + e.message));
  p.on("console", m => m.type() === "error" && errs.push(m.text()));
  await login(p, "national.admin");
  let bad = 0;
  for (const tab of TABS) {
    await p.click(`a[href="${tab}"]`);
    await p.waitForTimeout(1500);
    const of = await p.evaluate(() => ({ s: document.documentElement.scrollWidth, c: document.documentElement.clientWidth }));
    if (of.s > of.c + 1) { problems.push(`overflow ${w}px ${tab}: ${of.s}>${of.c}`); bad++; }
    const junk = await p.locator('main').evaluate(el => (el.innerText.match(/NaN|Infinity|undefined|\[object/g) || []).length);
    if (junk) { problems.push(`bad values on ${tab} @${w} (${junk})`); bad++; }
  }
  console.log(`  ${w}px: ${bad ? bad + " issue(s)" : "clean"}  console=${errs.length}`);
  if (errs.length) problems.push(`console @${w}: ${errs.slice(0,2).join(" | ")}`);
  await p.close();
}

console.log("\n=== roles ===");
for (const user of ["national.admin","state.admin","district.admin","block.admin","village.user","stores.manager"]) {
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = [];
  p.on("pageerror", e => errs.push("PAGEERROR " + e.message));
  p.on("console", m => m.type() === "error" && errs.push(m.text()));
  await login(p, user);
  const scope = (await p.locator('header span').allInnerTexts()).find(t => t.includes("·")) ?? "?";
  let blanks = 0;
  for (const tab of TABS) {
    await p.click(`a[href="${tab}"]`);
    await p.waitForTimeout(1300);
    const txt = (await p.locator("main").innerText()).trim();
    if (txt.length < 150) { blanks++; problems.push(`near-empty ${tab} for ${user}`); }
  }
  console.log(`  ${user.padEnd(16)} ${scope.padEnd(34)} blanks=${blanks} console=${errs.length}`);
  if (errs.length) problems.push(`console ${user}: ${errs.slice(0,2).join(" | ")}`);
  await p.close();
}

console.log("\n=== PROBLEMS ===");
console.log(problems.length ? problems.join("\n") : "(none)");
await b.close();
