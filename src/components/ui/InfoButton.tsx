"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { clsx } from "clsx";
import type { ChartExplanation, MetricExplanation } from "@/lib/api/contracts/explanation";

type FieldKey = Exclude<keyof MetricExplanation, "id" | "label">;

const FIELD_LABELS: [FieldKey, string][] = [
  ["meaning", "What it represents"], ["recordsCounted", "Records counted"], ["formula", "Formula"],
  ["numerator", "Numerator"], ["denominator", "Denominator"], ["dateRule", "Dates"],
  ["filterRules", "Filters"], ["eligibility", "Eligibility"], ["rounding", "Rounding"],
  ["missingValues", "Missing values"], ["zeroDenominator", "Zero denominator"],
];

const PANEL_WIDTH = 400;
const GAP = 8;
const MIN_SPACE_BELOW = 260;

interface Position { left: number; width: number; maxHeight: number; top?: number; bottom?: number }

/** Rules that every metric states identically are shown once instead of in each block. */
function sharedFields(metrics: MetricExplanation[]): FieldKey[] {
  if (metrics.length < 2) return [];
  return FIELD_LABELS.map(([key]) => key).filter((key) => {
    const first = metrics[0][key];
    return first !== null && metrics.every((metric) => metric[key] === first);
  });
}

function FieldRows({ source, keys }: { source: MetricExplanation; keys: FieldKey[] }) {
  const rows = FIELD_LABELS.filter(([key]) => keys.includes(key) && source[key]);
  if (rows.length === 0) return null;
  return (
    <dl className="space-y-1 text-[12px]">
      {rows.map(([key, label]) => (
        <div key={key} className="grid grid-cols-[104px_minmax(0,1fr)] gap-2">
          <dt className="text-ink-3">{label}</dt>
          <dd className={clsx("text-ink-2", key === "formula" && "font-mono text-[11.5px]")}>{source[key]}</dd>
        </div>
      ))}
    </dl>
  );
}

function MetricItem({ metric, keys }: { metric: MetricExplanation; keys: FieldKey[] }) {
  const hasDetails = FIELD_LABELS.some(([key]) => keys.includes(key) && metric[key]);
  const title = <span className="text-[12.5px] font-medium text-ink">{metric.label}</span>;
  if (!hasDetails) return <div className="rounded-lg border border-line-soft bg-base px-3 py-2">{title}</div>;
  return (
    <details className="group rounded-lg border border-line-soft bg-base">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2 [&::-webkit-details-marker]:hidden">
        {title}
        <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true" className="shrink-0 text-ink-3 transition-transform group-open:rotate-180">
          <path d="M2 3.5l3 3 3-3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </summary>
      <div className="border-t border-line-soft px-3 py-2">
        <FieldRows source={metric} keys={keys} />
      </div>
    </details>
  );
}

function ExplanationBody({ explanation, detailed }: { explanation: ChartExplanation; detailed: boolean }) {
  const shared = sharedFields(explanation.metrics);
  const perMetric = FIELD_LABELS.map(([key]) => key).filter((key) => !shared.includes(key));
  const sharedSource = explanation.metrics[0];
  return (
    <>
      <p className="text-[13px] leading-relaxed text-ink-2">{explanation.summary}</p>
      {explanation.formula && (
        <div className="mt-3 rounded-lg border border-line bg-base px-3 py-2.5">
          <div className="text-[12px] text-ink-3">Formula</div>
          <div className="mt-1 font-mono text-[12.5px] text-ink">{explanation.formula}</div>
        </div>
      )}
      {explanation.metrics.length > 0 && !detailed && (
        <p className="mt-3 text-[11.5px] text-ink-3">Click the icon for details on each of the {explanation.metrics.length} values.</p>
      )}
      {explanation.metrics.length > 0 && detailed && (
        <div className="mt-3">
          <div className="mb-1.5 text-[11px] font-medium uppercase tracking-wide text-ink-3">Each value</div>
          <div className="space-y-1.5">
            {explanation.metrics.map((metric) => <MetricItem key={metric.id} metric={metric} keys={perMetric} />)}
          </div>
          {shared.length > 0 && (
            <div className="mt-3 rounded-lg border border-line-soft px-3 py-2">
              <div className="mb-1.5 text-[11px] font-medium uppercase tracking-wide text-ink-3">Applies to all values</div>
              <FieldRows source={sharedSource} keys={shared} />
            </div>
          )}
        </div>
      )}
    </>
  );
}

/**
 * Reusable ⓘ button with a floating "How this chart is calculated" panel.
 * Hover or keyboard focus shows a short preview (summary and formula); click/tap
 * pins the panel and reveals per-value details. Closes on ×, Esc or an outside click.
 * The panel is portalled to <body> so card/table overflow cannot clip it.
 */
export function InfoButton({ explanation }: { explanation: ChartExplanation }) {
  const id = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [hover, setHover] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [position, setPosition] = useState<Position | null>(null);
  const open = (hover || pinned) && position !== null;

  const place = useCallback(() => {
    const rect = buttonRef.current?.getBoundingClientRect();
    if (!rect) return;
    const width = Math.min(PANEL_WIDTH, window.innerWidth - 2 * GAP);
    const left = Math.min(Math.max(rect.left, GAP), window.innerWidth - width - GAP);
    const below = window.innerHeight - rect.bottom - 2 * GAP;
    const above = rect.top - 2 * GAP;
    const cap = window.innerHeight * 0.7;
    if (below >= MIN_SPACE_BELOW || below >= above) {
      setPosition({ left, width, top: rect.bottom + GAP, maxHeight: Math.min(cap, below) });
    } else {
      setPosition({ left, width, bottom: window.innerHeight - rect.top + GAP, maxHeight: Math.min(cap, above) });
    }
  }, []);

  const cancelClose = () => { if (closeTimer.current) { clearTimeout(closeTimer.current); closeTimer.current = null; } };
  const show = () => { cancelClose(); place(); setHover(true); };
  const scheduleHide = () => { cancelClose(); closeTimer.current = setTimeout(() => setHover(false), 120); };
  const closeAll = useCallback(() => { setHover(false); setPinned(false); }, []);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!buttonRef.current?.contains(target) && !panelRef.current?.contains(target)) closeAll();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") { closeAll(); buttonRef.current?.focus(); }
    };
    // Scrolling inside the panel must not re-anchor it; only page/container scroll and resize do.
    const onScroll = (event: Event) => { if (!panelRef.current?.contains(event.target as Node)) place(); };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", onScroll, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, [open, closeAll, place]);

  useEffect(() => () => { if (closeTimer.current) clearTimeout(closeTimer.current); }, []);

  const onClick = () => {
    if (open && pinned) closeAll();
    else { cancelClose(); place(); setPinned(true); }
  };

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label="How this chart is calculated"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={onClick}
        onMouseEnter={show}
        onMouseLeave={scheduleHide}
        onFocus={show}
        onBlur={(event) => { if (!panelRef.current?.contains(event.relatedTarget as Node)) scheduleHide(); }}
        className={clsx(
          "ml-2 inline-flex h-[22px] w-[22px] items-center justify-center rounded-full border align-middle transition-colors",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
          open ? "border-primary bg-panel text-primary" : "border-line bg-base text-ink-3 hover:border-primary hover:text-primary",
        )}
      >
        <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.5" />
          <path d="M8 7.2v4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="8" cy="4.9" r="0.95" fill="currentColor" />
        </svg>
      </button>
      {open && position && createPortal(
        <div
          ref={panelRef}
          id={id}
          role="dialog"
          aria-label="How this chart is calculated"
          onMouseEnter={cancelClose}
          onMouseLeave={scheduleHide}
          style={{ position: "fixed", top: position.top, bottom: position.bottom, left: position.left, width: position.width, maxHeight: position.maxHeight }}
          className="z-50 flex flex-col rounded-xl border border-line bg-panel text-left font-normal shadow-[var(--shadow)]"
        >
          <div className="flex shrink-0 items-center justify-between gap-3 px-4 pb-2 pt-3">
            <div className="text-[14px] font-semibold text-ink">How this chart is calculated</div>
            <button type="button" aria-label="Close" onClick={closeAll} className="rounded p-1 text-ink-3 hover:text-ink">
              <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-3">
            <ExplanationBody explanation={explanation} detailed={pinned} />
          </div>
          {explanation.source && (
            <div className="flex shrink-0 items-center justify-between gap-2 border-t border-line-soft px-4 py-2 text-[11px] text-ink-3">
              <span>Source</span>
              <span className="rounded-sm border border-line bg-base px-1.5 py-px font-mono text-[10.5px] text-ink-2">{explanation.source}</span>
            </div>
          )}
        </div>,
        document.body,
      )}
    </>
  );
}
