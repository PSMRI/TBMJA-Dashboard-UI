import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const { answerQuestion, exactMatchResolver, normalise, FALLBACK_TEXT } = await import("../src/features/assistant/core.ts");
const { QUESTIONS } = await import("../src/features/assistant/questions.ts");
const { AnswerCard } = await import("../src/features/assistant/AnswerCard.tsx");

const context = { place: "Dhule" };
const outcomes = {
  screened: 9000, cxr: 4500, presumptive: 300, abnormalXray: 0, sputum: 0, truenat: 200, tbDetected: 30, asymptomaticTb: 0,
  conf: 20, tbDx: 0, treated: 27, newRelapseTreated: 0, rif: 0, drtb: 0, drtbTreated: 0, cxrEligible: 5000, tnEligible: 250,
  sputumCollected: null, symptomatic: null, abnormalCxr: null, households: null, change: {}, tbFound: {},
};
const data = {
  outcomes,
  unscreened: { enumerated: 10000 },
  followup: { lists: [{ key: "noTx", count: 3 }], reportingAsOf: "2026-12-10T17:01:00" },
  camps: { summary: { conducted: 12, ongoing: 2, villages: 14, teams: 4, mopUp: null, mopUpThreshold: null }, mopUpVillages: null },
  breakdown: { level: "village", rows: [
    { name: "B", screened: 50, enumerated: 100, coverage: 50 },
    { name: "A", screened: 90, enumerated: 100, coverage: 90 },
    { name: "C", screened: 0, enumerated: 0, coverage: null },
  ] },
};
const load = async (key) => data[key];
const ask = (id) => answerQuestion(QUESTIONS.find((question) => question.id === id), load, context);

test("questions match exactly, ignoring case, spacing and trailing punctuation; anything else is unknown", async () => {
  assert.equal(normalise("  How IS   screening coverage?? "), "how is screening coverage");
  assert.deepEqual(await exactMatchResolver.resolve("how is screening coverage", QUESTIONS), { type: "question", id: "coverage" });
  assert.deepEqual(await exactMatchResolver.resolve("how is coverage in Dhule?", QUESTIONS), { type: "unknown" });
  assert.equal(FALLBACK_TEXT, "We'll get back to you shortly on this!");
});

test("every question has a unique id and text, and only loads the datasets it declares", async () => {
  assert.equal(new Set(QUESTIONS.map((question) => question.id)).size, QUESTIONS.length);
  assert.equal(new Set(QUESTIONS.map((question) => normalise(question.text))).size, QUESTIONS.length);
  const ids = new Set(QUESTIONS.map((question) => question.id));
  for (const question of QUESTIONS) for (const next of question.followUps ?? []) assert.ok(ids.has(next), `${question.id} → ${next}`);
  for (const question of QUESTIONS) {
    const asked = [];
    const answer = await answerQuestion(question, async (key) => { asked.push(key); return data[key]; }, context);
    assert.deepEqual(asked.sort(), [...question.needs].sort(), question.id);
    assert.ok(answer.text.length > 0, question.id);
  }
});

test("answers use the API figures and the place the filters select", async () => {
  const coverage = await ask("coverage");
  assert.match(coverage.text, /In Dhule, 90\.0% of the enumerated population has been screened \(9,000 of 10,000 people\)/);
  assert.deepEqual(coverage.facts[0], { label: "Coverage", value: "90.0%", band: "ok" });
  assert.equal(coverage.link.href, "/screening");
  // Areas below the filters as bars against the Overview aim; an area without coverage is left out.
  assert.equal(coverage.bars.title, "Coverage by village");
  assert.deepEqual(coverage.bars.rows.map((row) => [row.label, row.band]), [["A", "ok"], ["B", "bad"]]);
  assert.deepEqual(coverage.badge, { text: "1 village below aim", band: "warn" });
  // The API sent no change against the previous period, so none is shown.
  assert.equal(coverage.change, undefined);
  assert.match((await ask("waiting")).text, /^3 people diagnosed with TB in Dhule/);
  const lowest = await ask("lowest-coverage-areas");
  assert.deepEqual(lowest.bars.rows.map((row) => row.label), ["B", "A"]);
});

test("figures the API leaves out are said to be missing, never filled in", async () => {
  assert.match((await ask("households")).text, /did not return a household count/);
  const mopUp = await ask("mop-up");
  assert.match(mopUp.text, /did not return a mop-up count/);
  assert.equal(mopUp.facts[0].value, "—");
  assert.equal(mopUp.table, undefined);
  assert.equal((await ask("presumptive")).facts.find((fact) => fact.label === "Sputum collected").value, "—");
});

test("an API failure rejects so the page can say the data could not be loaded", async () => {
  const failing = async () => { throw { status: 500 }; };
  await assert.rejects(answerQuestion(QUESTIONS.find((question) => question.id === "coverage"), failing, context));
});

test("a reply renders its sentence, figures and a link to the page; unknown questions get the fixed reply", async () => {
  const question = QUESTIONS.find((entry) => entry.id === "coverage");
  const followUps = QUESTIONS.filter((entry) => question.followUps.includes(entry.id));
  const html = renderToStaticMarkup(createElement(AnswerCard, { reply: { kind: "answer", question, answer: await ask("coverage") }, at: "14:18", followUps, onAsk: () => {} }));
  assert.match(html, /Screening coverage overview[\s\S]*14:18/);
  assert.match(html, /9,000 of 10,000 people/);
  assert.match(html, /<a href="\/screening"[^>]*>[\s\S]*Open Screening/);
  assert.match(html, /Copy summary/);
  assert.match(html, /Follow up:[\s\S]*Which areas have the lowest screening coverage\?/);
  assert.match(renderToStaticMarkup(createElement(AnswerCard, { reply: { kind: "fallback" }, at: "" })), /We&#x27;ll get back to you shortly on this!/);
  assert.match(renderToStaticMarkup(createElement(AnswerCard, { reply: { kind: "error", message: "Try again." }, at: "" })), /Could not load the data\. Try again\./);
});
