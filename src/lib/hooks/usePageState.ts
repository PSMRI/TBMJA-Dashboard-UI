import { useState } from "react";

/** Pages needed for `total` rows; an empty list still has one (empty) page. */
export const pageCount = (total: number, pageSize: number) => Math.max(Math.ceil(total / pageSize), 1);

/**
 * The current page (counted from 0) of a paged table. It returns to the first page whenever `resetKey` changes,
 * so a new search, sort or filter never leaves you on a page that no longer exists. Works the same whether the
 * rows are sliced in the browser or fetched a page at a time.
 */
export function usePageState(resetKey: string) {
  const [state, setState] = useState({ key: "", page: 0 });
  const page = state.key === resetKey ? state.page : 0;
  return { page, setPage: (next: number) => setState({ key: resetKey, page: Math.max(next, 0) }) };
}
