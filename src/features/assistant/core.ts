import type { CampsData } from "@/lib/api/contracts/camps";
import type { BreakdownData, FollowupData, UnscreenedData } from "@/lib/api/contracts/dashboard";
import type { OutcomesResponse } from "@/types/live";

/**
 * The assistant's shared contracts. Nothing here knows about React, Redux or how a question was understood,
 * so the same questions, data and answers serve today's exact-match resolver and a future AI resolver.
 */

/** Everything a question may read, keyed by the existing API it comes from. */
export interface AssistantData {
  outcomes: OutcomesResponse;
  unscreened: UnscreenedData;
  followup: FollowupData;
  camps: CampsData;
  breakdown: BreakdownData;
}
export type DataKey = keyof AssistantData;
/** Fetches one dataset for the current filters. A failure rejects with the API error. */
export type DataLoader = <K extends DataKey>(key: K) => Promise<AssistantData[K]>;

export type Band = "ok" | "warn" | "bad";
export interface Fact { label: string; value: string; band?: Band }
export interface AnswerTable { title: string; columns: string[]; rows: string[][] }
/** Percentages drawn as bars against an aim, e.g. coverage by district. */
export interface AnswerBars { title: string; target: number | null; rows: { label: string; value: number; detail: string; band?: Band }[] }
/** One reply, whoever produced it. `link` opens the dashboard page with the detail. */
export interface Answer {
  /** Card heading; the question is used when absent. */
  title?: string;
  text: string;
  /** Change against the previous period, as the API reports it. */
  change?: { value: number; label: string };
  facts?: Fact[];
  bars?: AnswerBars;
  table?: AnswerTable;
  /** A short status shown beside the actions, e.g. "2 districts below aim". */
  badge?: { text: string; band: Band };
  link?: { href: string; label: string };
}
/** What every answer may mention besides the data: the place the filters select. */
export interface AnswerContext { place: string }

export interface Question {
  id: string;
  group: string;
  text: string;
  /** The datasets `answer` reads; they are loaded before it runs. */
  needs: readonly DataKey[];
  /** Ids of questions worth asking next. */
  followUps?: readonly string[];
  answer(data: Partial<AssistantData>, context: AnswerContext): Answer;
}

/** Types `answer` against exactly the datasets the question declares, so a missing `needs` entry is a type error. */
export function defineQuestion<K extends DataKey>(question: {
  id: string; group: string; text: string; needs: readonly K[]; followUps?: readonly string[];
  answer(data: Pick<AssistantData, K>, context: AnswerContext): Answer;
}): Question {
  return question as unknown as Question;
}

/** Loads what the question needs, then builds its answer. Rejects if any dataset fails. */
export async function answerQuestion(question: Question, load: DataLoader, context: AnswerContext): Promise<Answer> {
  const loaded = await Promise.all(question.needs.map(async (key) => [key, await load(key)] as const));
  return question.answer(Object.fromEntries(loaded) as Partial<AssistantData>, context);
}

/** How a typed message maps to a question. An AI resolver implements the same interface. */
export type Resolution = { type: "question"; id: string } | { type: "unknown" };
export interface Resolver {
  resolve(input: string, questions: readonly Question[]): Promise<Resolution>;
}

/** The answer as plain text, for copying or for a future AI to quote. */
export function answerText(answer: Answer): string {
  return [
    answer.title, answer.text,
    ...(answer.facts ?? []).map((fact) => `${fact.label}: ${fact.value}`),
    ...(answer.bars ? [answer.bars.title, ...answer.bars.rows.map((row) => `${row.label}: ${row.detail}`)] : []),
    ...(answer.table ? [answer.table.title, ...answer.table.rows.map((row) => row.join(" · "))] : []),
  ].filter(Boolean).join("\n");
}

export const FALLBACK_TEXT = "We'll get back to you shortly on this!";

/** Case, repeated spaces and trailing punctuation do not change a question. */
export function normalise(text: string): string {
  return text.toLowerCase().replace(/\s+/g, " ").trim().replace(/[\s?.!]+$/, "");
}

/** Answers only the listed questions, matched exactly after `normalise`. */
export const exactMatchResolver: Resolver = {
  async resolve(input, questions) {
    const wanted = normalise(input);
    const match = questions.find((question) => normalise(question.text) === wanted);
    return match ? { type: "question", id: match.id } : { type: "unknown" };
  },
};
