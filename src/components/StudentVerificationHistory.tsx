"use client";

import { clsx } from "clsx";
import { useEffect, useState } from "react";
import { Block } from "@/components/ui/Block";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { PageHeader } from "@/components/ui/PageHeader";
import { Pagination } from "@/components/ui/Pagination";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { VerdictPill } from "@/components/VerdictPill";
import { getStudentVerificationHistory, type StudentVerificationRecord } from "@/lib/api";
import { formatCount, formatDayShort, formatTime, initialsOf } from "@/lib/format";

const PAGE_SIZE = 20;

const columns: Column<StudentVerificationRecord>[] = [
  // On phones the card starts with who it was, and ends with when.
  { id: "when", header: "When", className: "as-table:align-middle as-table:whitespace-nowrap as-list:order-last as-list:pl-11", cell: (record) => <span className="text-neutral-600 as-list:text-code">{formatDayShort(record.verifiedAt)}, {formatTime(record.verifiedAt)}</span> },
  {
    id: "checked-by", header: "Checked by", className: "as-table:min-w-44 as-table:align-middle",
    cell: (record) => {
      const anonymous = record.verifiedBy === "Anonymous";
      return (
        <span className="flex items-center gap-3">
          <span aria-hidden="true" className={clsx("flex size-8 shrink-0 items-center justify-center rounded-full text-caption font-semibold", anonymous ? "border border-dashed border-neutral-500 text-neutral-600" : "bg-charcoal text-brass-light")}>{anonymous ? "?" : initialsOf(record.verifiedBy)}</span>
          <span className="min-w-0 text-[17px]/6 font-semibold wrap-anywhere">{record.verifiedBy}</span>
        </span>
      );
    },
  },
  { id: "certificate", header: "Certificate", className: "as-table:min-w-40 as-table:align-middle as-list:pl-11", cell: (record) => <span className="wrap-anywhere text-neutral-700">{record.certificate?.certificateType ?? "Certificate"}</span> },
  {
    id: "result", header: "Result they saw", className: "as-table:align-middle as-list:pl-11",
    cell: (record) => <VerdictPill result={record.result} />,
  },
  { id: "method", header: "How", className: "as-table:align-middle as-list:pl-11", cell: (record) => <span className="text-neutral-700">{record.method === "QR" ? "Scanned the QR code" : "Entered the ID"}</span> },
];

export function StudentVerificationHistory() {
  const [records, setRecords] = useState<StudentVerificationRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    void getStudentVerificationHistory(page, PAGE_SIZE)
      .then((response) => {
        if (!active) return;
        setRecords(response.verifications);
        setTotal(response.pagination.total);
      })
      .catch((requestError: unknown) => {
        if (active) setError(requestError instanceof Error ? requestError.message : "History could not be loaded.");
      })
      .finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, [attempt, page]);

  function load(nextPage: number) {
    setIsLoading(true);
    setError("");
    setPage(nextPage);
    setAttempt((current) => current + 1);
  }

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Verification history" />
      {error ? (
        <ErrorState onRetry={() => load(page)} title="The history could not be loaded">{error}</ErrorState>
      ) : !isLoading && total === 0 ? (
        <Block><EmptyState drawing="scan" title="No checks yet">When somebody checks one of your certificates, it is listed here.</EmptyState></Block>
      ) : (
        <Block>
          <p className="mono-label py-4 text-neutral-600" role="status">{total > 0 ? formatCount(total, "check") : "Loading…"}</p>
          <DataTable caption="Checks of your certificates, newest first" columns={columns} loading={isLoading} needs="md" rowKey={(record) => record.id} rowProps={(record) => ({ "data-check": record.id })} rows={records} />
          {total > 0 && <Pagination disabled={isLoading} onPageChange={load} page={page} pageSize={PAGE_SIZE} total={total} />}
          <p className="mt-4 text-code text-neutral-600">Employers are named. People without an account show as Anonymous.</p>
        </Block>
      )}
    </div>
  );
}
