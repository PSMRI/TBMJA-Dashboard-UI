import { clsx } from "clsx";
import type { ReactNode } from "react";
import { Paginated } from "@/components/ui/Paginated";

export interface DataTableColumn<Row> {
  key: string;
  header: string;
  align?: "left" | "right";
  render: (row: Row) => ReactNode;
}

export function DataTable<Row>({
  columns,
  rows,
  onRowClick,
  rowKey,
  pageSize,
  resetKey = "",
  noun,
}: {
  columns: DataTableColumn<Row>[];
  rows: Row[];
  onRowClick?: (row: Row) => void;
  rowKey: (row: Row) => string;
  /** Draw this many rows at a time with a pager underneath. Without it every row is drawn. */
  pageSize?: number;
  /** What the rows depend on, so a change returns to the first page. */
  resetKey?: string;
  noun?: string;
}) {
  const table = (shown: Row[]) => (
    <div className="overflow-x-auto">
      <table className="w-full text-[12px]">
        <thead className="sticky top-0 bg-white">
          <tr>
            {columns.map((col) => (
              <th
                key={col.key}
                className={clsx(
                  "whitespace-nowrap border-b border-line-soft px-4 py-2 text-[11px] font-medium text-ink-3",
                  col.align === "right" ? "text-right" : "text-left"
                )}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {shown.map((row) => (
            <tr
              key={rowKey(row)}
              onClick={() => onRowClick?.(row)}
              className={clsx(
                "border-b border-line-soft last:border-0",
                onRowClick && "cursor-pointer hover:bg-base"
              )}
            >
              {columns.map((col) => (
                <td
                  key={col.key}
                  className={clsx("whitespace-nowrap px-4 py-2 text-ink", col.align === "right" && "text-right tabular-nums")}
                >
                  {col.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
  return pageSize === undefined ? table(rows) : <Paginated items={rows} pageSize={pageSize} resetKey={resetKey} noun={noun}>{table}</Paginated>;
}
