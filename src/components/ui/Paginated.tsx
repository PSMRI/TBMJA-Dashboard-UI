"use client";

import type { ReactNode } from "react";
import { pageCount, usePageState } from "@/lib/hooks/usePageState";
import { Pager } from "./Pager";

/**
 * Pages a list that is already loaded: hands `children` one page of `items` and draws the footer under it.
 * `resetKey` names what the list depends on (a search, a filter), so a change returns to the first page.
 * For lists the server pages, use `usePageState` and `Pager` directly.
 */
export function Paginated<T>({ items, pageSize = 10, resetKey, noun, children }: {
  items: T[];
  pageSize?: number;
  resetKey: string;
  noun?: string;
  children: (rows: T[]) => ReactNode;
}) {
  const { page: requested, setPage } = usePageState(`${resetKey}|${items.length}`);
  const pages = pageCount(items.length, pageSize);
  const page = Math.min(requested, pages - 1);
  return (
    <>
      {children(items.slice(page * pageSize, (page + 1) * pageSize))}
      <Pager page={page} pages={pages} total={items.length} pageSize={pageSize} noun={noun} onPage={setPage} />
    </>
  );
}
