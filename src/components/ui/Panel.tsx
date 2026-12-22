import type { ReactNode } from "react";
import { clsx } from "clsx";

/** Card shell matching the prototype: header (title + helper), body, source footer. */
export function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <section
      className={clsx(
        "min-w-0 rounded-xl border border-line bg-panel shadow-[var(--shadow)]",
        className
      )}
    >
      {children}
    </section>
  );
}

export function PanelHeader({
  title,
  helper,
  action,
  info,
}: {
  title: string;
  helper?: string;
  action?: ReactNode;
  /** Optional ⓘ button (see ChartInfo); rendered inside the title so the header layout is unchanged. */
  info?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line-soft px-4 py-2.5">
      <h2 className="text-[13px] font-semibold text-ink">{title}{info}</h2>
      {(helper || action) && (
        <div className="text-xs text-ink-3">
          {helper}
          {action}
        </div>
      )}
    </header>
  );
}

export function PanelBody({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={clsx("p-4", className)}>{children}</div>;
}

/** The data sources behind a panel; with none named, the footer is left out instead of showing a guess. */
export function PanelFooter({ sources }: { sources: string[] }) {
  if (sources.length === 0) return null;
  return (
    <div className="border-t border-line-soft px-4 py-2">
      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-ink-3">
        <span>Source:</span>
        {sources.map((s) => (
          <span
            key={s}
            className="rounded-sm border border-line bg-base px-1.5 py-px font-mono text-[10.5px] text-ink-2"
          >
            {s}
          </span>
        ))}
      </div>
    </div>
  );
}
