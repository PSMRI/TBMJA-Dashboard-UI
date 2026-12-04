import { chromium } from "playwright";
const PORT = process.env.PORT ?? "3000";
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
const p = await b.newPage({ viewport: { width: 1500, height: 900 } });
const api = [];
p.on("response", async r => {
  if (r.url().includes("/api/dashboard/outcomes")) api.push(`${r.status()} ${r.url()}`);
});
p.on("requestfailed", r => { if (r.url().includes("outcomes")) api.push(`FAILED ${r.failure()?.errorText}`); });
const errs = [];
p.on("console", m => { if (m.type() === "error") errs.push(m.text()); });

await p.goto(`http://localhost:${PORT}/login`, { waitUntil: "networkidle" });
await p.fill('input[placeholder="e.g. district.admin"]', "national.admin");
await p.fill('input[type="password"]', "Demo@123");
await p.click('button[type="submit"]');
await p.waitForURL("**/overview");
await p.waitForTimeout(4500);

console.log(`port ${PORT}`);
console.log("API calls to /api/dashboard/outcomes:", api.length ? api.join(" | ") : "NONE ATTEMPTED");
const banner = await p.locator("main div").first().innerText();
console.log("\nbanner:", banner.replace(/\n+/g, " | ").slice(0, 200));
console.log("\nKPIs:", (await p.locator('div.text-\\[30px\\]').allInnerTexts()).join(" | "));
console.log("\nconsole errors:", errs.length ? errs.slice(0,3).map(e=>e.slice(0,120)).join(" | ") : "(none)");
await b.close();
