"use client";

import { useEffect, useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Block } from "@/components/ui/Block";
import { Button } from "@/components/ui/Button";
import { ShortId } from "@/components/ui/CopyButton";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Field, Input } from "@/components/ui/Field";
import { PageHeader } from "@/components/ui/PageHeader";
import { Pagination } from "@/components/ui/Pagination";
import { Select } from "@/components/ui/Select";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { VerdictPill } from "@/components/VerdictPill";
import { getInstitutionVerifications, type InstitutionVerificationFilters, type InstitutionVerificationRecord } from "@/lib/api";
import { formatCount, formatDayShort, formatTime } from "@/lib/format";

const PAGE_SIZE = 20;
const emptyFilters: Required<InstitutionVerificationFilters> = { result: "", from: "", to: "" };

const columns: Column<InstitutionVerificationRecord>[] = [
  {
    id: "when", header: "When", className: "as-table:whitespace-nowrap",
    cell: (record) => <span className="as-list:text-code as-list:text-neutral-600"><span className="as-table:block">{formatDayShort(record.verifiedAt)}</span><span className="as-table:hidden">, </span><span className="as-table:font-mono as-table:text-code as-table:text-neutral-600">{formatTime(record.verifiedAt)}</span></span>,
  },
  { id: "by", header: "Verified by", className: "as-table:min-w-32", cell: (record) => <span className="text-[17px]/6 font-semibold wrap-anywhere">{record.verifiedBy}</span> },
  { id: "result", header: "Result", cell: (record) => <VerdictPill audience="institution" result={record.result} /> },
  {
    id: "certificate", header: "Certificate", className: "as-table:min-w-36",
    cell: (record) => (
      <>
        <span className="block wrap-anywhere">{record.certificate?.certificateType ?? "Certificate"}</span>
        {record.certificate && <ShortId value={record.certificate.certificateUid} what="certificate ID" />}
      </>
    ),
  },
  {
    id: "student", header: "Student", className: "as-table:min-w-32",
    cell: (record) => <><span className="block wrap-anywhere">{record.student?.fullName ?? "Unknown student"}</span>{record.student && <span className="block font-mono text-code text-neutral-600">{record.student.studentNumber}</span>}</>,
  },
  { id: "method", header: "How", cell: (record) => <span className="text-neutral-700 as-list:text-code">{record.method === "QR" ? "Scanned the QR code" : "Entered the ID"}</span> },
];

/** Every check of the institution's certificates, newest first, by result and by day. */
export function InstitutionVerificationActivity() {
  const [records, setRecords] = useState<InstitutionVerificationRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [query, setQuery] = useState({ page: 1, filters: emptyFilters, attempt: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastTampered, setLastTampered] = useState<InstitutionVerificationRecord | null>(null);
  const { page, filters } = query;
  const isFiltered = Boolean(filters.result || filters.from || filters.to);
  const rangeProblem = filters.from && filters.to && filters.from > filters.to ? "Choose an end date on or after the start date." : "";

  useEffect(() => {
    if (query.filters.from && query.filters.to && query.filters.from > query.filters.to) return;
    let active = true;
    void getInstitutionVerifications(query.page, PAGE_SIZE, query.filters)
      .then((response) => {
        if (!active) return;
        setRecords(response.verifications);
        setTotal(response.pagination.total);
      })
      .catch((requestError: unknown) => {
        if (active) setError(requestError instanceof Error ? requestError.message : "Verification activity could not be loaded.");
      })
      .finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, [query]);

  // The most serious thing that can happen to a certificate is said first, wherever it is in the list.
  useEffect(() => {
    let active = true;
    void getInstitutionVerifications(1, 1, { result: "TAMPERED" })
      .then((response) => { if (active) setLastTampered(response.verifications.find((record) => record.result === "TAMPERED") ?? null); })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);

  function load(next: { page?: number; filters?: typeof emptyFilters }) {
    const nextFilters = next.filters ?? filters;
    setIsLoading(!(nextFilters.from && nextFilters.to && nextFilters.from > nextFilters.to));
    setError("");
    setQuery({ page: next.page ?? 1, filters: nextFilters, attempt: query.attempt + 1 });
  }
  const changeFilter = (change: Partial<typeof emptyFilters>) => load({ filters: { ...filters, ...change } });

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Verification activity" />
      {lastTampered && (
        <Alert action={filters.result !== "TAMPERED" && <Button onClick={() => load({ filters: { ...emptyFilters, result: "TAMPERED" } })} size="sm">See the check</Button>} live="off" tone="danger">
          <strong className="font-semibold">One of your certificates was reported as tampered on {formatDayShort(lastTampered.verifiedAt)}.</strong> Its stored data no longer matches its public record. If you did not change it, contact the platform administrator.
        </Alert>
      )}
      <Block>
        <div className="flex flex-wrap items-end gap-3 pt-4 pb-6">
          <Field className="max-md:basis-full" label="Result">
            {(control) => (
              <Select {...control} onChange={(event) => changeFilter({ result: event.target.value })} value={filters.result}>
                <option value="">All results</option>
                <option value="VALID">Valid</option>
                <option value="REVOKED">Revoked</option>
                <option value="TAMPERED">Tampered</option>
                <option value="PENDING_CHAIN">Pending-chain</option>
              </Select>
            )}
          </Field>
          <Field className="max-md:grow max-md:basis-36" label="From">{(control) => <Input {...control} max={filters.to || undefined} onChange={(event) => changeFilter({ from: event.target.value })} type="date" value={filters.from} />}</Field>
          <Field className="max-md:grow max-md:basis-36" label="To">{(control) => <Input {...control} min={filters.from || undefined} onChange={(event) => changeFilter({ to: event.target.value })} type="date" value={filters.to} />}</Field>
          {isFiltered && <Button onClick={() => load({ filters: emptyFilters })} variant="ghost">Clear filters</Button>}
          <p className="mono-label ml-auto self-end pb-3 text-neutral-600 max-md:ml-0 max-md:basis-full max-md:pb-0" role="status">{isLoading ? "Loading…" : error || rangeProblem ? "" : formatCount(total, "check")}</p>
          {rangeProblem && <p className="basis-full text-code text-danger-700" role="alert">{rangeProblem}</p>}
        </div>
        {error ? (
          <ErrorState onRetry={() => load({ page })} title="The checks could not be loaded">{error}</ErrorState>
        ) : !isLoading && total === 0 ? (
          isFiltered
            ? <EmptyState action={<Button onClick={() => load({ filters: emptyFilters })}>Clear filters</Button>} drawing="search" title="No checks match these filters" />
            : <EmptyState drawing="scan" title="No checks yet">When somebody checks one of your certificates, it is listed here.</EmptyState>
        ) : (
          <>
            <DataTable caption="Checks of your certificates, newest first" columns={columns} loading={isLoading} needs="lg" rowKey={(record) => record.id} rowProps={(record) => ({ "data-check": record.id })} rows={records} />
            {total > 0 && <Pagination disabled={isLoading} onPageChange={(next) => load({ page: next })} page={page} pageSize={PAGE_SIZE} total={total} />}
          </>
        )}
      </Block>
    </div>
  );
}
