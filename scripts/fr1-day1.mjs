import { chromium } from "playwright";
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
const p = await b.newPage({ viewport: { width: 1600, height: 1000 } });
const errs = [];
p.on("pageerror", e => errs.push("PAGEERROR " + e.message));
p.on("console", m => m.type() === "error" && errs.push(m.text()));

await p.goto("http://localhost:3101/login", { waitUntil: "networkidle" });
await p.fill('input[placeholder="e.g. district.admin"]', "national.admin");
await p.fill('input[type="password"]', "Demo@123");
await p.click('button[type="submit"]');
await p.waitForURL("**/overview");
await p.waitForTimeout(2200);

const sels = await p.locator("select").evaluateAll(ss => ss.map(s => s.getAttribute("aria-label") || s.title));
console.log("DB-01 filters :", sels.join(", "));
console.log("DB-03 status  :", sels.includes("Camp status") ? "camp-status present" : "MISSING");
console.log("DB-03 range   :", (await p.locator('button:has-text("Custom")').count()) ? "custom range present" : "MISSING");

const reach = await p.locator("main div").first().innerText();
console.log("DB-06 reach   :", reach.replace(/\n/g, " ").slice(0, 200));
console.log("DB-05 as-of   :", /Data as of/.test(reach) ? "per-geography timestamp shown" : "MISSING");
console.log("DB-08 KPIs    :", await p.locator('[role="button"]').count(), "clickable cards");

await p.locator('select[aria-label="State"]').selectOption({ index: 1 });
await p.waitForTimeout(1300);
const d = await p.locator('select[aria-label="District"] option').count();
const t = await p.locator('select[aria-label="TB unit"] option').count();
console.log(`cascade       : state -> ${d - 1} districts, ${t - 1} TB units`);

await p.locator('select[aria-label="District"]').selectOption({ index: 1 });
await p.waitForTimeout(1300);
const ph = await p.locator('select[aria-label="PHI"] option').count();
const vi = await p.locator('select[aria-label="Village"] option').count();
console.log(`              : district -> ${ph - 1} PHIs, ${vi - 1} villages`);
console.log("DB-06 drilled :", (await p.locator("main div").first().innerText()).replace(/\n/g, " ").slice(0, 180));

// camp-status filter actually filters
await p.locator('select[aria-label="Camp status"]').selectOption("Not conducted");
await p.waitForTimeout(1300);
console.log("DB-03 applied :", (await p.locator("main div").first().innerText()).replace(/\n/g, " ").slice(0, 150));

console.log("\nconsole errors:", errs.length ? errs.slice(0,3).join(" | ") : "(none)");
await b.close();
