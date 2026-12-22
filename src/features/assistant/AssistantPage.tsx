"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { clsx } from "clsx";
import { Panel } from "@/components/ui/Panel";
import { AnswerCard } from "./AnswerCard";
import { normalise, type Question } from "./core";
import { useAssistant } from "./useAssistant";

const svg = (path: ReactNode, size = 15) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{path}</svg>
);
const ICON = {
  assistant: svg(<><rect x="4" y="3" width="13" height="17" rx="2" /><path d="M8 8h5M8 12h5M8 16h3" /><circle cx="17.5" cy="16.5" r="3" /><path d="m20 19 1.5 1.5" /></>, 20),
  filter: svg(<path d="M4 5h16l-6 7v6l-4 2v-8L4 5Z" />, 12),
  chat: svg(<><path d="M4 5h12v9H8l-4 3V5Z" /><path d="M16 9h4v9l-3-2h-6v-2" /></>),
  spark: svg(<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6" />),
  plus: svg(<><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M12 9v6M9 12h6" /></>),
  send: svg(<path d="M4 12 20 4l-4 16-4-7-8-1Z" />),
  search: svg(<><circle cx="11" cy="11" r="6" /><path d="m20 20-4-4" /></>),
  chevron: svg(<path d="m9 6 6 6-6 6" />, 14),
};

/** Short chip labels for the question groups: the first word, e.g. "Diagnosis & treatment" → "Diagnosis". */
const chipLabel = (group: string) => group.split(" ")[0];
/** Good first questions for the Quick start view. */
const STARTERS = ["summary", "coverage", "waiting", "mop-up", "lowest-coverage-areas", "refreshed"];

function Starters({ questions, onAsk }: { questions: readonly Question[]; onAsk: (text: string) => void }) {
  const starters = STARTERS.map((id) => questions.find((question) => question.id === id)).filter((question): question is Question => Boolean(question));
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {starters.map((question) => (
        <button key={question.id} type="button" onClick={() => onAsk(question.text)}
          className="rounded-xl border border-line bg-panel p-3 text-left hover:border-primary/50 hover:shadow-[var(--shadow)]">
          <span className="block text-[10.5px] font-semibold uppercase tracking-wide text-ink-3">{question.group}</span>
          <span className="mt-0.5 block text-[13px] font-medium text-ink">{question.text}</span>
        </button>
      ))}
    </div>
  );
}

function SuggestedQuestions({ questions, busy, onAsk }: { questions: readonly Question[]; busy: boolean; onAsk: (text: string) => void }) {
  const [search, setSearch] = useState("");
  const [group, setGroup] = useState<string | null>(null);
  const groups = [...new Set(questions.map((question) => question.group))];
  const term = normalise(search);
  const shown = questions.filter((question) => (!group || question.group === group) && (!term || normalise(question.text).includes(term)));

  return (
    <Panel className="flex max-h-[calc(100vh-14rem)] min-h-[520px] flex-col">
      <div className="space-y-3 border-b border-line-soft p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-[14px] font-semibold text-ink">Suggested questions</h2>
          <span className="rounded-full bg-base px-2 py-0.5 text-[11.5px] font-medium text-ink-2">{questions.length}</span>
        </div>
        <label className="flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-ink-3 focus-within:border-primary">
          {ICON.search}
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={`Filter ${questions.length} suggested questions…`}
            aria-label="Filter suggested questions" className="min-w-0 flex-1 bg-transparent text-[12.5px] text-ink outline-none placeholder:text-ink-3" />
        </label>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Question groups">
          {[null, ...groups].map((entry) => (
            <button key={entry ?? "all"} type="button" aria-pressed={group === entry} onClick={() => setGroup(entry)}
              className={clsx("rounded-full px-2.5 py-0.5 text-[11.5px] font-medium transition-colors", group === entry ? "bg-primary-deep text-white" : "bg-base text-ink-2 hover:text-ink")}>
              {entry ? chipLabel(entry) : "All"}
            </button>
          ))}
        </div>
      </div>
      <div className="flex-1 overflow-y-auto px-4 py-3">
        {shown.length === 0 && <p className="py-6 text-center text-[12.5px] text-ink-3">No suggested question matches.</p>}
        {groups.filter((entry) => shown.some((question) => question.group === entry)).map((entry) => (
          <section key={entry} aria-label={entry} className="mb-3">
            <h3 className="pb-1 text-[11px] font-semibold uppercase tracking-wide text-ink-2">{entry}</h3>
            <ul>
              {shown.filter((question) => question.group === entry).map((question) => (
                <li key={question.id}>
                  <button type="button" disabled={busy} onClick={() => onAsk(question.text)}
                    className="flex w-full items-center justify-between gap-3 rounded-md py-2 text-left text-[13px] text-ink hover:text-primary disabled:opacity-50">
                    {question.text}
                    <span className="shrink-0 text-ink-3">{ICON.chevron}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Panel>
  );
}

export function AssistantPage() {
  const { questions, messages, busy, place, period, ask, clear } = useAssistant();
  const [draft, setDraft] = useState("");
  const [view, setView] = useState<"conversation" | "quick-start">("conversation");
  const log = useRef<HTMLDivElement>(null);
  const byId = new Map(questions.map((question) => [question.id, question]));

  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight, behavior: "smooth" }); }, [messages]);

  const askAndShow = (text: string) => { setView("conversation"); void ask(text); };
  const tab = (id: typeof view, label: string, icon: ReactNode) => (
    <button type="button" role="tab" aria-selected={view === id} onClick={() => setView(id)}
      className={clsx("inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12.5px] font-medium", view === id ? "bg-panel text-ink shadow-[var(--shadow)]" : "text-ink-2 hover:text-ink")}>
      {icon}{label}
    </button>
  );

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
      <Panel className="flex max-h-[calc(100vh-14rem)] min-h-[520px] flex-col">
        <div className="space-y-3 border-b border-line-soft p-4">
          <div className="flex items-start gap-3">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-line bg-base text-primary-deep">{ICON.assistant}</div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-[16px] font-semibold text-ink">Programme assistant</h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[11.5px] font-medium text-primary">
                  {ICON.filter}{place}{period && ` · ${period}`}
                </span>
              </div>
              <p className="text-[12px] text-ink-3">Answers are grounded in your active portal filters above.</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div role="tablist" aria-label="Assistant view" className="inline-flex rounded-lg bg-base p-1">
              {tab("conversation", "Conversation", ICON.chat)}
              {tab("quick-start", "Quick start", ICON.spark)}
            </div>
            <button type="button" onClick={() => { clear(); setView("conversation"); }}
              className="inline-flex items-center gap-1.5 rounded-md border border-line px-3 py-1.5 text-[12.5px] font-medium text-ink hover:border-primary/50">
              {ICON.plus}New chat
            </button>
          </div>
        </div>

        {view === "quick-start" ? (
          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            <p className="text-[12.5px] text-ink-2">Start with one of these. Every answer uses the filters above and links to the page with the detail.</p>
            <Starters questions={questions} onAsk={askAndShow} />
          </div>
        ) : (
          <div ref={log} role="log" aria-live="polite" aria-label="Conversation" className="flex-1 space-y-4 overflow-y-auto p-4">
            {messages.length === 0 && (
              <div className="space-y-3 py-4">
                <p className="text-center text-[12.5px] text-ink-3">Pick a question from the list, type one below, or start with one of these.</p>
                <Starters questions={questions} onAsk={askAndShow} />
              </div>
            )}
            {messages.map((message) => message.from === "user" ? (
              <div key={message.id} className="flex justify-end">
                <div className="max-w-[80%] rounded-xl bg-primary-deep px-4 py-2.5 text-[13px] text-white">
                  <p>{message.text}</p>
                  <p className="mt-1 text-right font-mono text-[10.5px] text-white/70">{message.at}</p>
                </div>
              </div>
            ) : (
              <AnswerCard key={message.id} reply={message.reply} at={message.at} onAsk={busy ? undefined : askAndShow}
                followUps={message.reply?.kind === "answer" ? (message.reply.question.followUps ?? []).flatMap((id) => byId.get(id) ?? []) : []} />
            ))}
          </div>
        )}

        <form className="p-4 pt-0" onSubmit={(event) => { event.preventDefault(); if (!busy && draft.trim()) { askAndShow(draft); setDraft(""); } }}>
          <div className="flex items-center gap-2 rounded-xl border border-line bg-panel py-1.5 pl-4 pr-1.5 focus-within:border-primary">
            <input value={draft} onChange={(event) => setDraft(event.target.value)} aria-label="Ask a question"
              placeholder="Ask about screening coverage, camps, or definitions…"
              className="min-w-0 flex-1 bg-transparent py-1.5 text-[13px] text-ink outline-none placeholder:text-ink-3" />
            <span className="hidden text-[11.5px] font-medium text-ink-3 sm:inline">Enter to send</span>
            <button type="submit" disabled={busy || !draft.trim()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary-deep px-4 py-2 text-[12.5px] font-medium text-white hover:bg-primary disabled:opacity-50">
              {ICON.send}Send
            </button>
          </div>
        </form>
      </Panel>

      <SuggestedQuestions questions={questions} busy={busy} onAsk={askAndShow} />
    </div>
  );
}
