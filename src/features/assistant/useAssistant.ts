"use client";

import { useRef, useState } from "react";
import { useAppDispatch } from "@/lib/hooks/redux";
import { useProgrammeQuery } from "@/lib/hooks/useProgrammeQuery";
import { useGetFiltersQuery } from "@/lib/api/endpoints/filtersApi";
import { apiErrorMessage } from "@/lib/api/errors";
import { programmeScopeLabel } from "@/lib/programme/geography";
import { answerQuestion, exactMatchResolver, type Answer, type Question, type Resolver } from "./core";
import { createDataLoader } from "./dataLoader";
import { QUESTIONS } from "./questions";

/** What the assistant says back: an answer, the fixed fallback, or why the data could not be loaded. */
export type Reply = { kind: "answer"; answer: Answer; question: Question } | { kind: "fallback" } | { kind: "error"; message: string };
export type ChatMessage =
  | { id: number; at: string; from: "user"; text: string }
  | { id: number; at: string; from: "assistant"; reply: Reply | null };

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "2026-11-22" → "22 Nov". */
const dayLabel = (iso: string | null | undefined) =>
  iso && /^\d{4}-\d{2}-\d{2}/.test(iso) ? `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}` : null;
const clock = () => new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

/**
 * Chat state for the assistant page. Answers follow the shared filters and the signed-in user's scope.
 * `resolver` decides which question a message means; pass an AI resolver later without changing anything else.
 */
export function useAssistant({ resolver = exactMatchResolver, questions = QUESTIONS }: { resolver?: Resolver; questions?: readonly Question[] } = {}) {
  const dispatch = useAppDispatch();
  const query = useProgrammeQuery();
  const filterData = useGetFiltersQuery(query.context, { skip: query.skip }).currentData;
  const place = programmeScopeLabel(query.filters, filterData?.names);
  // The dates the filter bar shows: the chosen range, else the API's default period.
  const from = dayLabel(query.filters.from ?? filterData?.period.from);
  const to = dayLabel(query.filters.to ?? filterData?.period.to);
  const period = from && to ? `${from} – ${to}` : null;
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  // Answers belong to the filters they were asked with. When the filters change the chat starts again, and a reply
  // still loading is dropped because its message is gone. The key is a string: `query.context` is a new object each render.
  const scope = JSON.stringify(query.context);
  const [answeredScope, setAnsweredScope] = useState(scope);
  if (answeredScope !== scope) {
    setAnsweredScope(scope);
    setMessages([]);
  }
  const lastId = useRef(0);
  const busy = messages.some((message) => message.from === "assistant" && message.reply === null);

  async function replyTo(text: string): Promise<Reply> {
    const resolution = await resolver.resolve(text, questions);
    const question = resolution.type === "question" ? questions.find((entry) => entry.id === resolution.id) : undefined;
    if (!question) return { kind: "fallback" };
    if (question.needs.length > 0 && query.skip) {
      return { kind: "error", message: query.validationError ?? "Sign in to load programme data." };
    }
    try {
      return { kind: "answer", question, answer: await answerQuestion(question, createDataLoader(dispatch, query.context), { place }) };
    } catch (error) {
      return { kind: "error", message: apiErrorMessage(error as Parameters<typeof apiErrorMessage>[0]) };
    }
  }

  async function ask(text: string) {
    const trimmed = text.trim();
    if (!trimmed || busy) return;
    const questionId = ++lastId.current;
    const replyId = ++lastId.current;
    const at = clock();
    setMessages((current) => [...current, { id: questionId, at, from: "user", text: trimmed }, { id: replyId, at, from: "assistant", reply: null }]);
    const reply = await replyTo(trimmed);
    setMessages((current) => current.map((message) => (message.id === replyId ? { id: replyId, at: clock(), from: "assistant", reply } : message)));
  }

  return { questions, messages, busy, place, period, ask, clear: () => setMessages([]) };
}
