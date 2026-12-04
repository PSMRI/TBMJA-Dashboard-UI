import type { DistrictRecord } from "./baseData";
import type { QueuePerson } from "@/types/needsAction";

/**
 * Deterministic sample people for the work queues. Index-based, never random,
 * so a given geography always produces the same list (and so server and client
 * renders agree). Names are already masked here: the generator has no real
 * name to leak, which is the behaviour the production app must also have.
 */

const FIRST_INITIALS = "BLADKHSJMPRTGNV".split("");
const SURNAME_INITIALS = "TEONMKPSLDRBGHJ".split("");

const VILLAGES = [
  "Belgaon", "Tiktola", "Saldih", "Kespur", "Belpadar", "Gudpada", "Laknar",
  "Kespatna", "Korpal", "Kanguda", "Korpur", "Bastanar", "Chintalnar",
  "Dhanora", "Jagargunda", "Marjum", "Pidmel", "Tumnar", "Hiroli", "Basaguda",
];

const MONTHS = ["Sep", "Oct", "Nov"];

function maskedName(seed: number): string {
  const first = FIRST_INITIALS[seed % FIRST_INITIALS.length];
  const last = SURNAME_INITIALS[(seed * 7) % SURNAME_INITIALS.length];
  const firstDots = "•".repeat(4 + (seed % 3));
  const lastDots = "•".repeat(3 + ((seed * 3) % 4));
  return `${first}${firstDots} ${last}${lastDots}`;
}

/** Turns "days ago" into a "2 Sep"-style label, counting back from 25 Nov. */
function dateLabel(daysAgo: number): string {
  const dayOfYear = 329 - daysAgo; // 25 Nov 2026 is day 329
  const starts = [243, 273, 304]; // 1 Sep, 1 Oct, 1 Nov
  let monthIndex = 0;
  for (let i = starts.length - 1; i >= 0; i--) {
    if (dayOfYear >= starts[i]) {
      monthIndex = i;
      break;
    }
  }
  const day = Math.max(dayOfYear - starts[monthIndex] + 1, 1);
  return `${day} ${MONTHS[monthIndex]}`;
}

export function buildQueueRows(
  districts: DistrictRecord[],
  queueSeed: number,
  maxWaitDays: number,
  detailFor: (seed: number) => string,
  limit = 6
): QueuePerson[] {
  const rows: QueuePerson[] = [];

  districts.forEach((district, di) => {
    district.tus.forEach((tu, ti) => {
      const seed = queueSeed * 31 + di * 7 + ti;
      // Oldest first: the first rows of the first districts wait longest.
      const waitingDays = Math.max(maxWaitDays - (di * 4 + ti * 3 + queueSeed), 1);
      rows.push({
        maskedName: maskedName(seed),
        beneficiaryId: String(281000000 + seed * 104729),
        age: 14 + (seed * 13) % 66,
        sex: seed % 2 === 0 ? "M" : "F",
        village: VILLAGES[seed % VILLAGES.length],
        team: `${tu} Block Team`,
        since: dateLabel(waitingDays),
        waitingDays,
        detail: detailFor(seed),
      });
    });
  });

  return rows.sort((a, b) => b.waitingDays - a.waitingDays).slice(0, limit);
}

/**
 * Spreads a queue total across the five ageing buckets using fixed shares, with
 * the last bucket absorbing the remainder so the buckets always sum to `count`.
 */
export function ageingBuckets(count: number, shares: number[]) {
  const labels = ["0–3 d", "4–7 d", "8–14 d", "15–30 d", ">30 d"];
  let acc = 0;
  return labels.map((label, i) => {
    const value = i === labels.length - 1 ? count - acc : Math.round(count * shares[i]);
    acc += value;
    return { label, count: Math.max(value, 0) };
  });
}
