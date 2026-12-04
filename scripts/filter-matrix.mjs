import { chromium } from "playwright";
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
const p = await b.newPage({ viewport: { width: 1440, height: 1000 } });
const errs = [];
p.on("pageerror", e => errs.push(e.message));
p.on("console", m => m.type() === "error" && errs.push(m.text()));

await p.goto("http://localhost:3101/login", { waitUntil: "networkidle" });
await p.fill('input[placeholder="e.g. district.admin"]', "national.admin");
await p.fill('input[type="password"]', "Demo@123");
await p.click('button[type="submit"]');
await p.waitForURL("**/overview");
await p.waitForTimeout(1200);

const sel = p.locator("select");
async function read(tag) {
  await p.waitForTimeout(800);
  const screened = await p.locator('div.text-\\[30px\\]').first().innerText();
  const bars = await p.locator('section:has(h2:text-is("Screening coverage by district")), section:has(h2:text-is("Screening coverage by TB unit"))').first()
    .locator("svg .recharts-bar-rectangle").count();
  const tableRows = await p.locator('section:has(h2:text-is("State-wise performance")), section:has(h2:text-is("District-wise performance")), section:has(h2:text-is("TB unit-wise performance"))').first()
    .locator("tbody tr").count();
  const title = await p.locator('h2:text-is("Screening coverage by district"), h2:text-is("Screening coverage by TB unit")').first().innerText();
  console.log(`${tag.padEnd(34)} screened=${screened.padStart(9)}  bars=${bars}  rows=${tableRows}  [${title}]`);
  if (bars === 0 || tableRows === 0) console.log("   !!! EMPTY PANEL");
}

await read("All states");
for (const st of ["Chhattisgarh", "Jharkhand", "Odisha"]) {
  await sel.nth(0).selectOption(st);
  await read(st);
  const districts = (await sel.nth(1).locator("option").allInnerTexts()).filter(d => d !== "All districts");
  for (const d of districts) {
    await sel.nth(1).selectOption(d);
    await read(`${st} / ${d}`);
    await sel.nth(1).selectOption("All districts");
    await p.waitForTimeout(300);
  }
}
// period sweep
await sel.nth(0).selectOption("All states");
for (const per of ["Last 7 days", "This month", "Since launch"]) {
  await p.locator(`button:has-text("${per}")`).first().click();
  await read(`period: ${per}`);
}
console.log("errors:", errs.length ? errs.join(" | ") : "(none)");
await b.close();
