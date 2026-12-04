import { chromium } from "playwright";
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
const p = await b.newPage({ viewport: { width: 1600, height: 1200 } });
const errs = [];
p.on("pageerror", e => errs.push("PAGEERROR " + e.message));
p.on("console", m => m.type() === "error" && errs.push(m.text()));

await p.goto("http://localhost:3101/login", { waitUntil: "networkidle" });
await p.fill('input[placeholder="e.g. district.admin"]', "national.admin");
await p.fill('input[type="password"]', "Demo@123");
await p.click('button[type="submit"]');
await p.waitForURL("**/overview");
await p.waitForTimeout(1800);
await p.click('a[href="/screening"]');
await p.waitForTimeout(2200);

const rows = await p.locator("table tbody tr").evaluateAll(trs =>
  trs.map(tr => tr.innerText.replace(/\s+/g, " ").trim()).filter(t => t && !/^By /.test(t)));
console.log("DB-19 rows (" + rows.length + "):");
rows.slice(0, 12).forEach(r => console.log("   ", r.slice(0, 92)));

console.log("\nDB-20 checks:");
const checks = await p.locator("span:has-text('reconcile'), span:has-text('within'), span:has-text('never exceeds')").allInnerTexts();
checks.forEach(c => console.log("   ", c.trim()));

// numeric reconciliation, read from the DOM
const nums = await p.evaluate(() => {
  const cells = [...document.querySelectorAll("table tbody tr")].map(tr => {
    const tds = [...tr.querySelectorAll("td")];
    return { label: tds[0]?.innerText.split("\n")[0].trim(),
             screened: Number((tds[1]?.innerText || "").split("\n")[0].replace(/[^0-9]/g, "")) };
  }).filter(r => r.screened);
  const sexLabels = ["Male","Female","Transgender"];
  const ageLabels = ["0–1 year",">1–5 years",">5–15 years",">15–30 years",">30–60 years",">60 years"];
  const sum = ls => cells.filter(c => ls.includes(c.label)).reduce((t,c)=>t+c.screened,0);
  return { sex: sum(sexLabels), age: sum(ageLabels),
           total: cells.find(c => c.label === "Total")?.screened ?? 0,
           pregnant: cells.find(c => c.label === "Pregnant women")?.screened ?? 0,
           female: cells.find(c => c.label === "Female")?.screened ?? 0 };
});
console.log("\nDB-20 arithmetic:");
console.log(`    sex rows  = ${nums.sex.toLocaleString("en-IN")}`);
console.log(`    age rows  = ${nums.age.toLocaleString("en-IN")}`);
console.log(`    total     = ${nums.total.toLocaleString("en-IN")}  ${nums.sex===nums.total&&nums.age===nums.total ? "RECONCILES" : "MISMATCH"}`);
console.log(`    pregnant  = ${nums.pregnant.toLocaleString("en-IN")} (female ${nums.female.toLocaleString("en-IN")}) ${nums.pregnant<=nums.female ? "within" : "EXCEEDS"}; excluded from total: ${nums.sex===nums.total ? "yes" : "NO"}`);

// DB-22 drill-through
await p.locator("table tbody tr td button").first().click();
await p.waitForTimeout(1500);
console.log("\nDB-22 cell drill ->", p.url().replace("http://localhost:3101",""));
await p.goBack(); await p.waitForTimeout(1500);

// DB-23
const uns = await p.locator("section").last().innerText();
console.log("\nDB-23 unscreened:", uns.replace(/\n+/g," | ").slice(0, 320));

console.log("\nconsole errors:", errs.length ? errs.slice(0,3).join(" | ") : "(none)");
await b.close();
