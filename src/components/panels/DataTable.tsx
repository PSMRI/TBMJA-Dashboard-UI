import { clsx } from "clsx";
import type { ReactNode } from "react";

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
}: {
  columns: DataTableColumn<Row>[];
  rows: Row[];
  onRowClick?: (row: Row) => void;
  rowKey: (row: Row) => string;
}) {
  return (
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
          {rows.map((row) => (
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
}
