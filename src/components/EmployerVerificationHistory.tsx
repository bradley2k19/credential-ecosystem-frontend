"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Block } from "@/components/ui/Block";
import { Button } from "@/components/ui/Button";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { ShortId } from "@/components/ui/CopyButton";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Field, Input } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { Pagination } from "@/components/ui/Pagination";
import { Select } from "@/components/ui/Select";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { VerdictPill, verdictLabels } from "@/components/VerdictPill";
import { getEmployerVerificationHistory, type EmployerReportResult, type EmployerVerificationRecord } from "@/lib/api";
import { formatCount, formatDayShort, formatTime } from "@/lib/format";

const PAGE_SIZE = 20;

interface Filters {
  result: EmployerReportResult | "";
  from: string;
  to: string;
}
const noFilters: Filters = { result: "", from: "", to: "" };

const columns: Column<EmployerVerificationRecord>[] = [
  {
    id: "when", header: "When", className: "as-table:whitespace-nowrap",
    cell: (record) => <span className="as-list:text-code as-list:text-neutral-600"><span className="as-table:block">{formatDayShort(record.verifiedAt)}</span><span className="as-table:hidden">, </span><span className="as-table:text-code as-table:text-neutral-600">{formatTime(record.verifiedAt)}</span></span>,
  },
  { id: "result", header: "Result", cell: (record) => <VerdictPill result={record.result} /> },
  {
    id: "certificate", header: "Certificate", className: "as-table:min-w-40",
    // Tampered and unknown ones have no details: there is nothing that could be trusted.
    cell: (record) => record.certificate && record.result !== "TAMPERED"
      ? <><span className="block text-[17px]/6 font-semibold wrap-anywhere">{record.certificate.certificateType}</span><span className="block text-code wrap-anywhere text-neutral-600">{record.certificate.programName}</span></>
      : <span className="text-neutral-600 as-list:sr-only">No details</span>,
  },
  { id: "id", header: "Certificate ID", cell: (record) => <ShortId value={record.certificateUidQueried} what="certificate ID" /> },
  { id: "method", header: "How", cell: (record) => <span className="text-neutral-700 as-list:text-code">{record.method === "QR" ? "Scanned the QR code" : "Entered the ID"}</span> },
  {
    id: "again", header: "Check again", headerHidden: true, align: "end",
    cell: (record) => <Link className="text-link inline-flex items-center rounded-sm font-semibold whitespace-nowrap as-list:min-h-11" href={`/employer/dashboard?id=${encodeURIComponent(record.certificateUidQueried)}`}>Check again<span className="sr-only"> {record.certificateUidQueried}</span></Link>,
  },
];

/** Every check made from this account, newest first, by result and by day. */
export function EmployerVerificationHistory() {
  const [records, setRecords] = useState<EmployerVerificationRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [query, setQuery] = useState({ page: 1, filters: noFilters, attempt: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const { page, filters } = query;
  const isFiltered = Boolean(filters.result || filters.from || filters.to);
  // The server refuses such a range; it is said here, under the field, and nothing is sent.
  const rangeProblem = filters.from && filters.to && filters.from > filters.to ? "Choose an end date on or after the start date." : "";

  useEffect(() => {
    if (query.filters.from && query.filters.to && query.filters.from > query.filters.to) return;
    let active = true;
    void getEmployerVerificationHistory(query.page, PAGE_SIZE, query.filters)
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
  }, [query]);

  function load(next: { page?: number; filters?: Filters }) {
    const nextFilters = next.filters ?? filters;
    setIsLoading(!(nextFilters.from && nextFilters.to && nextFilters.from > nextFilters.to));
    setError("");
    setQuery({ page: next.page ?? 1, filters: nextFilters, attempt: query.attempt + 1 });
  }
  const changeFilter = (change: Partial<Filters>) => load({ filters: { ...filters, ...change } });

  return (
    <div className="flex flex-col gap-8">
      <PageHeader actions={<ButtonLink className="rounded-none!" href="/employer/reports" size="lg">Download as CSV</ButtonLink>} title="History" />
      <Block>
        <div className="flex flex-wrap items-end gap-3 pt-4 pb-6">
          <Field className="max-md:basis-full" label="Result">
            {(control) => (
              <Select {...control} onChange={(event) => changeFilter({ result: event.target.value as Filters["result"] })} value={filters.result}>
                <option value="">All results</option>
                <option value="VALID">{verdictLabels.valid}</option>
                <option value="REVOKED">{verdictLabels.revoked}</option>
                <option value="TAMPERED">{verdictLabels.tampered}</option>
                <option value="PENDING_CHAIN">{verdictLabels["pending-chain"]}</option>
                <option value="NOT_FOUND">{verdictLabels.not_found}</option>
              </Select>
            )}
          </Field>
          <Field className="max-md:grow max-md:basis-36" label="From">{(control) => <Input {...control} max={filters.to || undefined} onChange={(event) => changeFilter({ from: event.target.value })} type="date" value={filters.from} />}</Field>
          <Field className="max-md:grow max-md:basis-36" label="To">{(control) => <Input {...control} min={filters.from || undefined} onChange={(event) => changeFilter({ to: event.target.value })} type="date" value={filters.to} />}</Field>
          {isFiltered && <Button onClick={() => load({ filters: noFilters })} variant="ghost">Clear filters</Button>}
          <p className="mono-label ml-auto self-end pb-3 text-neutral-600 max-md:ml-0 max-md:basis-full max-md:pb-0" role="status">{isLoading ? "Loading…" : error || rangeProblem ? "" : formatCount(total, "check")}</p>
          {rangeProblem && <p className="basis-full text-code text-danger-700" role="alert">{rangeProblem}</p>}
        </div>
        {error ? (
          <ErrorState onRetry={() => load({ page })} title="The history could not be loaded">{error}</ErrorState>
        ) : !isLoading && total === 0 ? (
          isFiltered
            ? <EmptyState action={<Button onClick={() => load({ filters: noFilters })}>Clear filters</Button>} drawing="search" title="No checks match these filters" />
            : <EmptyState action={<ButtonLink href="/employer/dashboard" variant="primary">Verify a certificate</ButtonLink>} drawing="scan" title="No checks yet">Certificates you verify are kept here.</EmptyState>
        ) : (
          <>
            <DataTable caption="Your checks, newest first" columns={columns} loading={isLoading} needs="lg" rowKey={(record) => record.id} rowProps={(record) => ({ "data-check": record.id })} rows={records} />
            {total > 0 && <Pagination disabled={isLoading} onPageChange={(next) => load({ page: next })} page={page} pageSize={PAGE_SIZE} total={total} />}
            <p className="mt-4 text-code text-neutral-600">Every check made from this account, newest first. The download is on the Reports page, for the dates you choose.</p>
          </>
        )}
      </Block>
    </div>
  );
}
