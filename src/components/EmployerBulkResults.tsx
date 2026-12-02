"use client";

import { clsx } from "clsx";
import { CloudOff } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ShortId } from "@/components/ui/CopyButton";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { StatusPill } from "@/components/ui/StatusPill";
import { verdictLabels } from "@/components/VerdictPill";
import type { BatchVerificationItem, BatchVerificationResult } from "@/lib/api";
import { formatDateShort } from "@/lib/format";

/** The outcome of one ID in a bulk run. "unchecked" is not an outcome: nothing is known about that certificate. */
export type RowResult = BatchVerificationResult | "unchecked";
export type BulkFilter = "all" | RowResult;

export const bulkResultOrder: RowResult[] = ["valid", "revoked", "tampered", "pending-chain", "not_found", "invalid_format", "unchecked"];
export const bulkLabels: Record<RowResult, string> = { ...verdictLabels, invalid_format: "Invalid ID", unchecked: "Not checked" };

// Solid colours for the progress bar, in the hues of the verdicts.
const barColours: Record<RowResult, string> = {
  valid: "bg-success-600", revoked: "bg-danger-600", tampered: "bg-danger-900", "pending-chain": "bg-warning-600", not_found: "bg-neutral-500", invalid_format: "bg-neutral-300", unchecked: "",
};

/** How far the run is: one bar, with a part for each result so far. */
export function BulkProgressBar({ counts, checked, total }: { counts: Record<RowResult, number>; checked: number; total: number }) {
  return (
    <div aria-label="Verification progress" aria-valuemax={total} aria-valuemin={0} aria-valuenow={checked} className="flex h-2.5 overflow-hidden rounded-full bg-neutral-100" role="progressbar">
      {bulkResultOrder.map((result) => result !== "unchecked" && counts[result] > 0 && (
        <span className={clsx("h-full transition-[width] duration-300", barColours[result])} key={result} style={{ width: `${(counts[result] / total) * 100}%` }} />
      ))}
    </div>
  );
}

export function BulkFilters({ counts, total, filter, onChange }: { counts: Record<RowResult, number>; total: number; filter: BulkFilter; onChange: (filter: BulkFilter) => void }) {
  const options: { value: BulkFilter; label: string; count: number }[] = [
    { value: "all", label: "All", count: total },
    ...bulkResultOrder.filter((result) => counts[result] > 0).map((result) => ({ value: result, label: bulkLabels[result], count: counts[result] })),
  ];
  return (
    // One line on phones, which scrolls sideways inside the card. The padding keeps the focus rings whole.
    <div aria-label="Filter results" className="no-scrollbar relative -mx-1 flex gap-2 overflow-x-auto px-1 py-1 md:flex-wrap" role="group">
      {options.map((option) => (
        <button
          aria-pressed={filter === option.value}
          className={clsx("min-h-9 shrink-0 rounded-full border px-3.5 text-body-sm whitespace-nowrap max-md:min-h-11", filter === option.value ? "border-brand-900 bg-brand-900 font-semibold text-white" : "border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50")}
          key={option.value}
          onClick={() => onChange(option.value)}
          type="button"
        >
          {option.label} <span className={clsx("tabular-nums", filter !== option.value && "text-neutral-600")}>({option.count})</span>
        </button>
      ))}
    </div>
  );
}

export interface BulkRow {
  id: string;
  /** Its place in the pasted list. */
  position: number;
  item?: BatchVerificationItem;
  /** Being sent now; waiting for its turn; or its group failed. */
  progress: "checking" | "waiting" | "failed";
}

/** One row per ID, in the pasted order. A row without an answer is dashed and never has a verdict's colours. */
export function BulkResultsTable({ rows, isRunning, onOpenDetail, onRetry }: {
  rows: BulkRow[];
  isRunning: boolean;
  onOpenDetail: (id: string) => void;
  /** Sends the failed group of this ID again. */
  onRetry: (id: string) => void;
}) {
  const columns: Column<BulkRow>[] = [
    { id: "position", header: "#", className: "max-md:hidden", cell: (row) => <span className="text-neutral-600 tabular-nums">{row.position}</span> },
    { id: "id", header: "Certificate ID", className: "max-md:flex-1 max-md:basis-auto!", cell: (row) => <ShortId copyable={false} value={row.id} what="certificate ID" /> },
    {
      id: "result", header: "Result", className: "max-md:basis-auto!",
      cell: ({ item, progress }) => !item ? <span className="text-neutral-600">{progress === "checking" ? "Checking…" : bulkLabels.unchecked}</span>
        : item.result === "invalid_format" ? <span className="inline-block rounded-full border border-neutral-300 px-2.5 py-[3px] text-caption font-semibold text-neutral-700">{bulkLabels.invalid_format}</span>
        : <StatusPill label={bulkLabels[item.result]} set="verdict" value={item.result} />,
    },
    { id: "summary", header: "Summary", cell: (row) => <RowSummary row={row} /> },
    {
      id: "action", header: "Action", headerHidden: true, align: "end",
      cell: ({ id, item, progress }) => item?.summary ? (
        <Button aria-haspopup="dialog" className="-my-1.5 whitespace-nowrap max-md:-ml-4" onClick={() => onOpenDetail(id)} size="sm" variant="ghost"><span>Full verification<span className="sr-only"> of {id}</span></span></Button>
      ) : !item && progress === "failed" && (
        <Button className="max-md:w-full" disabled={isRunning} onClick={() => onRetry(id)} size="sm"><span>Try again<span className="sr-only"> with {id}</span></span></Button>
      ),
    },
  ];
  return <DataTable caption="Results, in the order of your list" columns={columns} minWidth={860} rowKey={(row) => row.id} rowProps={(row) => ({ "data-result": row.item?.result ?? "unchecked", "data-testid": "bulk-result-row" })} rows={rows} />;
}

function RowSummary({ row: { item, progress } }: { row: BulkRow }) {
  if (!item) {
    return progress === "failed" ? (
      <p className="flex items-start gap-2.5 rounded-md border border-dashed border-neutral-300 px-3 py-2 text-neutral-700">
        <CloudOff aria-hidden="true" className="mt-0.5 size-4 shrink-0" />This one could not be checked. It says nothing about the certificate.
      </p>
    ) : <span className="text-neutral-600 max-md:hidden">{progress === "checking" ? "Being compared with its public record" : "Waiting for its turn"}</span>;
  }
  if (item.result === "tampered") return <p className="font-semibold text-danger-900">Do not trust this certificate: its details do not match its blockchain record. Contact the issuing institution directly.</p>;
  if (item.result === "not_found") return <p className="text-neutral-700">No certificate exists with this ID.</p>;
  if (item.result === "invalid_format") return <p className="text-neutral-700">This isn&apos;t a valid certificate ID.</p>;
  if (!item.summary) return null;
  const { studentName, studentNumber, certificateType, programName, institutionName, issueDate } = item.summary;
  return (
    <div className="wrap-anywhere">
      <p className="font-semibold">{studentName} ({studentNumber})</p>
      <p className="text-neutral-700">{certificateType}, {programName}</p>
      <p className="text-code text-neutral-600">{institutionName} · issued {formatDateShort(issueDate)}</p>
      {item.result === "pending-chain" && <p className="text-code text-warning-700">Do not rely on it yet: its public record is still being confirmed.</p>}
    </div>
  );
}
