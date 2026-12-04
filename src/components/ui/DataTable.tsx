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
  /** Classes for the cell; use md: for the table and max-md: for the phone card, where a cell fills a line by default. */
  className?: string;
}

/** Room for the coloured edge of a row that stands out. */
const edge = "max-md:pr-3 max-md:pl-4 md:[&>td:first-child]:pl-4 md:[&>td:last-child]:pr-3";

/**
 * A table of ruled rows on the paper, and a ruled list below 768 px, with the same fields in the same order. There is one set of
 * elements, not two: only the display changes, so every row exists once for screen readers and for tests. The explicit
 * roles keep it a table for assistive technology when the display is no longer a table's.
 *
 * A table wider than its place scrolls inside it; the page itself never scrolls sideways.
 */
export function DataTable<Row>({ caption, columns, rows, rowKey, rowProps, rowTone, minWidth = 720, loading = false, skeletonRows = 8, highlightedKey }: {
  /** What the table lists, for screen readers. */
  caption: string;
  columns: Column<Row>[];
  rows: Row[];
  rowKey: (row: Row) => string;
  /** data-* attributes of a row. */
  rowProps?: (row: Row) => Record<`data-${string}`, string>;
  /** A row that has to stand out: something is wrong. */
  rowTone?: (row: Row) => "danger" | undefined;
  minWidth?: number;
  loading?: boolean;
  skeletonRows?: number;
  /** The row that has just been added or changed: white, with a brass edge. */
  highlightedKey?: string;
}) {
  const cellClass = (column: Column<Row>) => clsx("md:py-3.5 md:pr-6 md:last:pr-0 max-md:basis-full", column.align === "end" && "md:text-right", column.className);
  return (
    <div aria-busy={loading || undefined} className="relative -mx-1 overflow-x-auto px-1">
      {loading && <p className="sr-only" role="status">Loading: {caption}</p>}
      <table aria-label={caption} className="w-full border-collapse border-b border-line text-left text-[15px]/[22px] max-md:block md:min-w-(--table-min)" role="table" style={{ "--table-min": `${minWidth}px` } as CSSProperties}>
        <thead className="max-md:sr-only" role="rowgroup">
          <tr role="row">
            {columns.map((column) => (
              <th className={clsx("mono-label pr-6 pb-2.5 whitespace-nowrap text-brass-dark last:pr-0", column.align === "end" && "text-right")} key={column.id} role="columnheader" scope="col">
                {column.headerHidden ? <span className="sr-only">{column.header}</span> : column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="max-md:block" role="rowgroup">
          {loading
            ? Array.from({ length: skeletonRows }, (_, index) => (
              <tr aria-hidden="true" className="border-t border-line max-md:flex max-md:flex-wrap max-md:gap-y-2.5 max-md:py-5" key={index}>
                {columns.map((column, position) => (
                  <td className="max-md:basis-full md:py-[22px] md:pr-6" key={column.id}>
                    <Skeleton className={clsx("h-3", column.headerHidden ? "w-10" : position > 0 ? "w-3/5" : index % 2 ? "w-4/5" : "w-11/12")} />
                  </td>
                ))}
              </tr>
            ))
            : rows.map((row, index) => {
              const key = rowKey(row);
              return (
                <tr
                  className={clsx("row-in border-t border-line align-top max-md:flex max-md:flex-wrap max-md:gap-x-1.5 max-md:gap-y-1 max-md:py-4", key === highlightedKey ? `bg-white shadow-[inset_4px_0_0_var(--brass)] ${edge}` : rowTone?.(row) === "danger" ? `bg-danger-50 shadow-[inset_4px_0_0_var(--danger-700)] ${edge}` : "hover:bg-paper-2/60")}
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
