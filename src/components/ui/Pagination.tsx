import { clsx } from "clsx";
import { Button } from "@/components/ui/Button";
import { formatNumber } from "@/lib/format";

/** Which page numbers to show: the first, the last and those around the current one. 0 stands for a gap. */
function visiblePages(page: number, totalPages: number) {
  const wanted = [1, page - 1, page, page + 1, totalPages, ...(page <= 2 ? [3] : []), ...(page >= totalPages - 1 ? [totalPages - 2] : [])];
  const pages = [...new Set(wanted.filter((number) => number >= 1 && number <= totalPages))].sort((a, b) => a - b);
  return pages.flatMap((number, index) => (index > 0 && number - pages[index - 1] > 1 ? [0, number] : [number]));
}

/** The range shown and the numbered pages, under a table. On phones: Previous, "Page 2 of 5", Next. */
export function Pagination({ page, pageSize, total, onPageChange, disabled = false }: {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  disabled?: boolean;
}) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const first = total === 0 ? 0 : (page - 1) * pageSize + 1;
  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 px-4 py-3 text-body-sm text-neutral-600">
      <span>Showing {formatNumber(first)}–{formatNumber(Math.min(page * pageSize, total))} of {formatNumber(total)}</span>
      {totalPages > 1 && (
        <div className="flex items-center gap-1.5 max-md:w-full max-md:justify-between">
          <Button disabled={disabled || page <= 1} onClick={() => onPageChange(page - 1)} size="sm">Previous</Button>
          <span className="md:hidden">Page {formatNumber(page)} of {formatNumber(totalPages)}</span>
          {visiblePages(page, totalPages).map((number, index) => number === 0 ? (
            <span aria-hidden="true" className="max-md:hidden" key={`gap-${index}`}>…</span>
          ) : (
            <button
              aria-current={number === page ? "page" : undefined}
              aria-label={`Page ${number}`}
              className={clsx("h-8 min-w-8 rounded-md border px-2 text-code tabular-nums max-md:hidden", number === page ? "border-brand-200 bg-brand-50 font-semibold text-brand-800" : "border-neutral-200 bg-white text-neutral-900 hover:bg-neutral-50")}
              disabled={disabled}
              key={number}
              onClick={() => onPageChange(number)}
              type="button"
            >
              {formatNumber(number)}
            </button>
          ))}
          <Button disabled={disabled || page >= totalPages} onClick={() => onPageChange(page + 1)} size="sm">Next</Button>
        </div>
      )}
    </nav>
  );
}
