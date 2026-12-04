import { chromium } from "playwright";
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
const p = await b.newPage({ viewport: { width: 1600, height: 1100 } });
const errs = [];
p.on("pageerror", e => errs.push("PAGEERROR " + e.message));
p.on("console", m => m.type() === "error" && errs.push(m.text()));

await p.goto("http://localhost:3101/login", { waitUntil: "networkidle" });
await p.fill('input[placeholder="e.g. district.admin"]', "national.admin");
await p.fill('input[type="password"]', "Demo@123");
await p.click('button[type="submit"]');
await p.waitForURL("**/overview");
await p.waitForTimeout(1800);

await p.click('a[href="/villages"]');
await p.waitForTimeout(2000);
console.log("DB-09 list  :", await p.locator("tbody tr").count(), "villages listed");
console.log("  columns   :", (await p.locator("thead th").allInnerTexts()).join(" | "));
console.log("DB-10 search:", (await p.locator('input[placeholder*="Search village"]').count()) ? "present" : "MISSING");

// sort
await p.locator('th:has-text("COVERAGE")').click();
await p.waitForTimeout(700);
const first = await p.locator("tbody tr td").first().innerText();
console.log("DB-10 sort  : coverage sort ->", first);

// search filters
await p.fill('input[placeholder*="Search village"]', "Bor");
await p.waitForTimeout(700);
console.log("DB-10 filter:", await p.locator("tbody tr").count(), "rows match 'Bor'");
await p.fill('input[placeholder*="Search village"]', "");
await p.waitForTimeout(700);

// select a village -> camp summary (DB-11..18)
await p.locator("tbody tr").first().click();
await p.waitForTimeout(1800);
const summary = await p.locator("section").first().innerText();
console.log("\nDB-11..18 camp summary:");
console.log(summary.replace(/\n+/g, " | ").slice(0, 700));

// a not-conducted village must show a reason (DB-11)
await p.locator('select[aria-label="Camp status"]').selectOption("Not conducted");
await p.waitForTimeout(1600);
await p.locator("tbody tr").first().click();
await p.waitForTimeout(1600);
const nc = await p.locator("section").first().innerText();
console.log("\nDB-11 reason shown:", /Reason not conducted/i.test(nc) ? "YES" : "MISSING");
console.log("  ", nc.split("\n").find(l => /Reason/i.test(l)) ?? "");

console.log("\nconsole errors:", errs.length ? errs.slice(0,3).join(" | ") : "(none)");
await b.close();
