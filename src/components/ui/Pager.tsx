import { clsx } from "clsx";
import { formatIndianNumber } from "@/lib/utils/format";

/**
 * The footer every paged table shares. `page` counts from 0. Give `total` and `pageSize` to show the
 * "Showing a–b of N" range. Nothing is drawn when everything fits on one page.
 */
export function Pager({ page, pages, total, pageSize, noun = "rows", onPage, className }: {
  page: number;
  pages: number;
  total?: number;
  pageSize?: number;
  /** What the rows are, for the range text: "villages", "people". */
  noun?: string;
  onPage: (page: number) => void;
  className?: string;
}) {
  if (pages <= 1) return null;
  const range = total !== undefined && pageSize !== undefined
    ? `Showing ${formatIndianNumber(page * pageSize + 1)}–${formatIndianNumber(Math.min((page + 1) * pageSize, total))} of ${formatIndianNumber(total)} ${noun}`
    : null;
  const button = "font-medium text-primary hover:underline disabled:opacity-40";
  return (
    <nav aria-label="Pagination" className={clsx("flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-line-soft px-4 py-2 text-[11.5px] text-ink-3", range ? "justify-between" : "justify-end", className)}>
      {range && <span>{range}</span>}
      <span className="flex items-center gap-3">
        <span aria-current="page">Page {formatIndianNumber(page + 1)} of {formatIndianNumber(pages)}</span>
        <button type="button" onClick={() => onPage(page - 1)} disabled={page === 0} className={button}>Previous</button>
        <button type="button" onClick={() => onPage(page + 1)} disabled={page + 1 >= pages} className={button}>Next</button>
      </span>
    </nav>
  );
}
