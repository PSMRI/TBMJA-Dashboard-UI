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

await p.click('a[href="/beneficiaries"]');
await p.waitForTimeout(2000);
console.log("DB-24 list cols:", (await p.locator("thead th").allInnerTexts()).filter(Boolean).join(" | "));

// open a profile
await p.locator('button:has-text("Profile")').first().click();
await p.waitForURL("**/beneficiaries/**");
await p.waitForTimeout(2500);
console.log("DB-25 route     :", p.url().replace("http://localhost:3101",""));

const groups = await p.locator("section h2").allInnerTexts();
console.log(`DB-25 groups (${groups.length}):`, groups.join(" | "));

const masked = await p.locator("span:has-text('masked')").count();
console.log("DB-25 masked    :", masked, "fields tagged masked");

const prov = await p.locator('section:has(h2:text("Record provenance"))').innerText();
console.log("DB-26 provenance:", prov.replace(/\n+/g," | ").slice(0, 220));

// X-ray viewer
const canvas = await p.locator("canvas").count();
if (canvas) {
  const ctrls = await p.locator('input[type="range"]').evaluateAll(xs => xs.map(x => x.getAttribute("aria-label")));
  console.log("X-ray controls  :", ctrls.join(", "));
  const meta = await p.locator("canvas").evaluate(c => {
    const ctx = c.getContext("2d");
    const d = ctx.getImageData(0,0,c.width,c.height).data;
    let min=255,max=0,sum=0;
    for (let i=0;i<d.length;i+=4){ const g=d[i]; if(g<min)min=g; if(g>max)max=g; sum+=g; }
    return { min, max, mean: Math.round(sum/(d.length/4)) };
  });
  console.log("X-ray pixels    : min", meta.min, "max", meta.max, "mean", meta.mean, meta.max>meta.min ? "(image rendered)" : "(BLANK)");
  // window change must alter the pixels
  await p.locator('input[aria-label="Window width"]').fill("600");
  await p.waitForTimeout(600);
  const after = await p.locator("canvas").evaluate(c => {
    const d = c.getContext("2d").getImageData(0,0,c.width,c.height).data;
    let sum=0; for (let i=0;i<d.length;i+=4) sum+=d[i];
    return Math.round(sum/(d.length/4));
  });
  console.log("window change   :", meta.mean, "->", after, after!==meta.mean ? "(windowing works)" : "(NO EFFECT)");
} else {
  console.log("X-ray           : no study on this beneficiary (valid — X-ray not done)");
}

console.log("\nconsole errors:", errs.length ? errs.slice(0,3).join(" | ") : "(none)");
await b.close();
