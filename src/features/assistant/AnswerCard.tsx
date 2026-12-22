"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { clsx } from "clsx";
import { answerText, FALLBACK_TEXT, type Band, type Question } from "./core";
import type { Reply } from "./useAssistant";

const BADGE: Record<Band, string> = { ok: "bg-ok-bg text-ok", warn: "bg-warn-bg text-[#9a6210]", bad: "bg-bad-bg text-bad" };
const VALUE: Record<Band, string> = { ok: "text-ok", warn: "text-[#9a6210]", bad: "text-bad" };
const BAR: Record<Band, string> = { ok: "bg-ok", warn: "bg-warn", bad: "bg-bad" };

const svg = (path: ReactNode, size = 14) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{path}</svg>
);
export const BOT_ICON = svg(<><rect x="5" y="8" width="14" height="11" rx="3" /><path d="M12 4v4M9 13h.01M15 13h.01M10 16h4" /></>, 16);

/** The assistant's avatar beside each of its replies. */
function Avatar() {
  return <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-primary-deep text-white">{BOT_ICON}</div>;
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() => { void navigator.clipboard?.writeText(text).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); }); }}
      className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline"
    >
      {svg(<><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V5a2 2 0 0 1 2-2h8" /></>)}
      {copied ? "Copied" : "Copy summary"}
    </button>
  );
}

/** One assistant reply: heading, sentence, key figures, bars or a table, actions and follow-up questions. */
export function AnswerCard({ reply, at, followUps = [], onAsk }: { reply: Reply | null; at: string; followUps?: readonly Question[]; onAsk?: (text: string) => void }) {
  if (reply === null || reply.kind !== "answer") {
    return (
      <div className="flex gap-3">
        <Avatar />
        <div className={clsx("rounded-xl border px-4 py-3 text-[13px]", reply?.kind === "error" ? "border-bad/30 bg-bad-bg text-bad" : "border-line bg-base/60 text-ink")}>
          {reply === null && <span role="status" className="text-ink-3">Looking that up…</span>}
          {reply?.kind === "fallback" && FALLBACK_TEXT}
          {reply?.kind === "error" && <>Could not load the data. {reply.message}</>}
        </div>
      </div>
    );
  }

  const { answer, question } = reply;
  const { change, facts, bars, table, badge, link } = answer;
  return (
    <div className="flex gap-3">
      <Avatar />
      <div className="min-w-0 flex-1 space-y-2.5">
        <article className="space-y-3 rounded-xl border border-line bg-base/60 p-4 text-[13px] text-ink">
          <header className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-[13px] font-semibold">{answer.title ?? question.text}</h3>
              {change && (
                <span className={clsx("rounded-full px-2 py-px text-[11px] font-medium", change.value >= 0 ? "bg-ok-bg text-ok" : "bg-bad-bg text-bad")}>
                  {change.value >= 0 ? "+" : ""}{change.value.toFixed(1)}% {change.label}
                </span>
              )}
            </div>
            <span className="font-mono text-[11px] text-ink-3">{at}</span>
          </header>

          <p className="leading-relaxed">{answer.text}</p>

          {facts && facts.length > 0 && (
            <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {facts.map((fact) => (
                <div key={fact.label} className="rounded-lg border border-line bg-panel px-3 py-2.5">
                  <dt className="text-[11.5px] text-ink-3">{fact.label}</dt>
                  <dd className={clsx("tnum mt-0.5 text-[17px] font-semibold", fact.band ? VALUE[fact.band] : "text-ink")}>{fact.value}</dd>
                </div>
              ))}
            </dl>
          )}

          {bars && (
            <div className="rounded-lg border border-line bg-panel p-3">
              <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                <h4 className="text-[12.5px] font-semibold">{bars.title}</h4>
                {bars.target !== null && <span className="text-[11.5px] text-ink-3">Target benchmark: ≥{bars.target}%</span>}
              </div>
              <ul className="space-y-1.5">
                {bars.rows.map((row) => (
                  <li key={row.label} className="grid grid-cols-[minmax(0,9rem)_minmax(0,1fr)_auto] items-center gap-3 text-[12.5px]">
                    <span className="truncate">{row.label}</span>
                    <span className="h-2 overflow-hidden rounded-full bg-line-soft" aria-hidden="true">
                      <span className={clsx("block h-full rounded-full", row.band ? BAR[row.band] : "bg-chart-blue")} style={{ width: `${Math.min(Math.max(row.value, 0), 100)}%` }} />
                    </span>
                    <span className={clsx("tnum text-right font-mono text-[12px]", row.band === "bad" ? "text-bad" : "text-ink-2")}>{row.detail}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {table && (
            <div className="overflow-x-auto rounded-lg border border-line bg-panel p-3">
              <table className="w-full text-[12px]">
                <caption className="pb-1.5 text-left text-[12.5px] font-semibold">{table.title}</caption>
                <thead>
                  <tr className="border-b border-line text-left text-ink-3">
                    {table.columns.map((column) => <th key={column} scope="col" className="px-2 py-1 font-medium">{column}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {table.rows.map((row, index) => (
                    <tr key={index} className="border-b border-line-soft last:border-0">
                      {row.map((cell, cellIndex) => <td key={cellIndex} className="tnum px-2 py-1">{cell}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-line-soft pt-2.5 text-[12.5px]">
            <div className="flex flex-wrap items-center gap-4">
              <CopyButton text={answerText({ ...answer, title: answer.title ?? question.text })} />
              {link && (
                <Link href={link.href} className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline">
                  {svg(<><path d="M14 4h6v6M20 4l-9 9" /><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" /></>)}
                  {link.label}
                </Link>
              )}
            </div>
            {badge && <span className={clsx("rounded-md px-2 py-0.5 text-[11.5px] font-medium", BADGE[badge.band])}>{badge.text}</span>}
          </footer>
        </article>

        {followUps.length > 0 && onAsk && (
          <div className="flex flex-wrap items-center gap-2 text-[12.5px]">
            <span className="font-medium text-ink-2">Follow up:</span>
            {followUps.map((next) => (
              <button key={next.id} type="button" onClick={() => onAsk(next.text)}
                className="rounded-full border border-line bg-panel px-3 py-1 text-ink hover:border-primary/50 hover:text-primary">
                {next.text}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
