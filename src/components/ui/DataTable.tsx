import { clsx } from "clsx";
import type { CSSProperties, ReactNode } from "react";
import { Skeleton } from "@/components/ui/states";

export interface Column<Row> {
  id: string;
  header: string;
  /** The header is read out but not shown (for the actions column). */
  headerHidden?: boolean;
  cell: (row: Row) => ReactNode;
  align?: "end";
  /** Classes for the cell; use as-table: for the table and as-list: for the list, where a cell fills a line by default. */
  className?: string;
}

/** Room for the coloured edge of a row that stands out. */
const edge = "as-list:pr-3 as-list:pl-4 as-table:[&>td:first-child]:pl-4 as-table:[&>td:last-child]:pr-3";

/** The width its columns need. With less, the table is a list. The names are the containers of as-table and as-list (globals.css). */
const widths = { sm: "[container-name:table-sm]", md: "[container-name:table-md]", lg: "[container-name:table-lg]" };

/**
 * A table of ruled rows on the paper, and a ruled list where there is no room for its columns, with the same fields in the
 * same order. It looks at its own place, not at the window, so no column is ever beyond an edge. There is one set of elements,
 * not two: only the display changes, so every row exists once for screen readers and for tests. The explicit roles keep it a
 * table for assistive technology when the display is no longer a table's.
 */
export function DataTable<Row>({ caption, columns, rows, rowKey, rowProps, rowTone, needs = "sm", loading = false, skeletonRows = 8, highlightedKey }: {
  /** What the table lists, for screen readers. */
  caption: string;
  columns: Column<Row>[];
  rows: Row[];
  rowKey: (row: Row) => string;
  /** data-* attributes of a row. */
  rowProps?: (row: Row) => Record<`data-${string}`, string>;
  /** A row that has to stand out: something is wrong. */
  rowTone?: (row: Row) => "danger" | undefined;
  /** The room its columns need: 640, 832 or 896 px. */
  needs?: keyof typeof widths;
  loading?: boolean;
  skeletonRows?: number;
  /** The row that has just been added or changed: white, with a brass edge. */
  highlightedKey?: string;
}) {
  const cellClass = (column: Column<Row>) => clsx("as-table:py-3.5 as-table:pr-5 as-table:last:pr-0 as-list:min-w-0 as-list:basis-full", column.align === "end" && "as-table:text-right", column.className);
  return (
    <div aria-busy={loading || undefined} className={clsx("relative [container-type:inline-size]", widths[needs])}>
      {loading && <p className="sr-only" role="status">Loading: {caption}</p>}
      <table aria-label={caption} className="w-full border-collapse border-b border-line text-left text-[15px]/[22px] as-list:block" role="table">
        <thead className="as-list:sr-only" role="rowgroup">
          <tr role="row">
            {columns.map((column) => (
              <th className={clsx("mono-label pr-5 pb-2.5 align-bottom text-brass-dark last:pr-0", column.align === "end" && "text-right")} key={column.id} role="columnheader" scope="col">
                {column.headerHidden ? <span className="sr-only">{column.header}</span> : column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="as-list:block" role="rowgroup">
          {loading
            ? Array.from({ length: skeletonRows }, (_, index) => (
              <tr aria-hidden="true" className="border-t border-line as-list:flex as-list:flex-wrap as-list:gap-y-2.5 as-list:py-5" key={index}>
                {columns.map((column, position) => (
                  <td className="as-list:basis-full as-table:py-[22px] as-table:pr-5" key={column.id}>
                    <Skeleton className={clsx("h-3", column.headerHidden ? "w-10" : position > 0 ? "w-3/5" : index % 2 ? "w-4/5" : "w-11/12")} />
                  </td>
                ))}
              </tr>
            ))
            : rows.map((row, index) => {
              const key = rowKey(row);
              return (
                <tr
                  className={clsx("row-in border-t border-line align-top as-list:flex as-list:flex-wrap as-list:gap-x-1.5 as-list:gap-y-1 as-list:py-4", key === highlightedKey ? `bg-white shadow-[inset_4px_0_0_var(--brass)] ${edge}` : rowTone?.(row) === "danger" ? `bg-danger-50 shadow-[inset_4px_0_0_var(--danger-700)] ${edge}` : "hover:bg-paper-2/60")}
                  key={key}
                  role="row"
                  style={{ "--row": Math.min(index, 8) } as CSSProperties}
                  {...rowProps?.(row)}
                >
                  {columns.map((column) => <td className={cellClass(column)} key={column.id} role="cell">{column.cell(row)}</td>)}
                </tr>
              );
            })}
        </tbody>
      </table>
    </div>
  );
}
