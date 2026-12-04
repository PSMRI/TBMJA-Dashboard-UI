import { chromium } from "playwright";

// Run against a server started with NEXT_PUBLIC_LATENCY_CHAOS set, e.g.
//   NEXT_PUBLIC_LATENCY_CHAOS=1400 npm run dev -- -p 3103
//   PORT=3103 node scripts/race.mjs
// Rapidly switch state A -> B -> C under random latency. Whatever is on screen
// at the end must match the LAST selected state, not whichever response was
// slowest to arrive.
const EXPECTED = { Chhattisgarh: "1,70,129", Jharkhand: "1,62,692", Odisha: "1,54,717" };
const PORT = process.env.PORT ?? "3103";
const BASE = `http://localhost:${PORT}`;
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
let fails = 0, runs = 0;

for (let attempt = 0; attempt < 6; attempt++) {
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.goto(`${BASE}/login`, { waitUntil: "networkidle" });
  await p.fill('input[placeholder="e.g. district.admin"]', "national.admin");
  await p.fill('input[type="password"]', "Demo@123");
  await p.click('button[type="submit"]');
  await p.waitForURL("**/overview");
  await p.waitForTimeout(2500);

  const sel = p.locator("select").first();
  const order = ["Chhattisgarh", "Jharkhand", "Odisha"];
  for (const s of order) { await sel.selectOption(s); await p.waitForTimeout(90); }
  const last = order[order.length - 1];

  await p.waitForTimeout(4000);
  const shown = (await p.locator('div.text-\\[30px\\]').first().innerText()).trim();
  runs++;
  const ok = shown === EXPECTED[last];
  if (!ok) fails++;
  console.log(`  run ${attempt + 1}: last=${last} expected=${EXPECTED[last]} shown=${shown} ${ok ? "OK" : "STALE <-- BUG"}`);
  await p.close();
}
console.log(`\n${runs - fails}/${runs} runs showed the correct state`);
await b.close();
process.exit(fails ? 1 : 0);
