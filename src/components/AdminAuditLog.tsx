"use client";

import { ShieldAlert } from "lucide-react";
import { useEffect, useState } from "react";
import { Block } from "@/components/ui/Block";
import { Breakable } from "@/components/ui/Breakable";
import { Button } from "@/components/ui/Button";
import { ShortId } from "@/components/ui/CopyButton";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { FilterChips } from "@/components/ui/FilterChips";
import { PageHeader } from "@/components/ui/PageHeader";
import { Pagination } from "@/components/ui/Pagination";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { StatusPill } from "@/components/ui/StatusPill";
import { getAdminAuditLogs, type AdminAuditLog as AdminAuditLogEntry } from "@/lib/api";
import { formatCount, formatDayShort, formatTime, shortenMiddle } from "@/lib/format";
import { EXPLORER_TX_URL } from "@/lib/onChain";

const PAGE_SIZE = 20;

const actionLabels: Record<string, string> = {
  INSTITUTION_VERIFIED: "Institution verified",
  INSTITUTION_UNVERIFIED: "Institution unverified",
  ISSUER_GRANTED: "Issuer access granted",
  ISSUER_REVOKED: "Issuer access revoked",
  // Written by the system, not an administrator: verification found the blockchain saying revoked while the
  // database says active.
  VERIFICATION_STATUS_MISMATCH: "Security: status mismatch",
};

const filters = [
  { value: "", label: "All" },
  { value: "VERIFICATION_STATUS_MISMATCH", label: "Security events" },
  { value: "INSTITUTION_VERIFIED", label: "Verified" },
  { value: "INSTITUTION_UNVERIFIED", label: "Unverified" },
  { value: "ISSUER_GRANTED", label: "Access granted" },
  { value: "ISSUER_REVOKED", label: "Access revoked" },
];

const outcomes = { CONFIRMED: "confirmed", PENDING: "pending", FAILED: "failed" } as const;

const columns: Column<AdminAuditLogEntry>[] = [
  {
    id: "when", header: "When", className: "as-table:whitespace-nowrap",
    cell: (entry) => <span className="as-list:text-code as-list:text-neutral-700"><span className="as-table:block">{formatDayShort(entry.createdAt)}</span><span className="as-table:hidden">, </span><span className="as-table:font-mono as-table:text-code as-table:text-neutral-700">{formatTime(entry.createdAt)}</span></span>,
  },
  {
    id: "action", header: "Action",
    cell: (entry) => entry.system
      ? <span className="inline-flex items-start gap-2 text-[17px]/6 font-semibold text-danger-900"><ShieldAlert aria-hidden="true" className="mt-[3px] size-[18px] shrink-0 text-danger-700" />{actionLabels[entry.action] ?? entry.action}</span>
      : <span className="text-[17px]/6 font-semibold">{actionLabels[entry.action] ?? entry.action}</span>,
  },
  { id: "institution", header: "Institution", className: "wrap-anywhere as-table:min-w-36", cell: (entry) => entry.institution?.name ?? "Unknown institution" },
  { id: "by", header: "By", className: "wrap-anywhere as-table:min-w-40", cell: (entry) => entry.system ? <span className="font-semibold">The system</span> : <span className="font-mono text-code text-neutral-700"><Breakable>{entry.adminEmail ?? "Unknown"}</Breakable></span> },
  { id: "details", header: "Details", cell: (entry) => entry.system ? <SecurityDetails entry={entry} /> : <AuditDetails entry={entry} /> },
];

const securityProps = (entry: AdminAuditLogEntry): Record<`data-${string}`, string> => (entry.system ? { "data-security-entry": "" } : {});

export function AdminAuditLog() {
  const [entries, setEntries] = useState<AdminAuditLogEntry[]>([]);
  const [actionFilter, setActionFilter] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    void getAdminAuditLogs(page, PAGE_SIZE, actionFilter)
      .then((response) => {
        if (!active) return;
        setEntries(response.auditLogs);
        setTotal(response.pagination.total);
      })
      .catch((requestError: unknown) => {
        if (active) setError(requestError instanceof Error ? requestError.message : "The audit log could not be loaded.");
      })
      .finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, [actionFilter, attempt, page]);

  function startLoading() {
    setIsLoading(true);
    setError("");
  }

  function changePage(nextPage: number) {
    startLoading();
    setPage(nextPage);
  }

  function changeAction(action: string) {
    startLoading();
    setActionFilter(action);
    setPage(1);
  }

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Audit log" />
      <Block>
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 pt-4 pb-6">
          <FilterChips label="Action" onChange={changeAction} options={filters} value={actionFilter} />
          <p className="mono-label text-neutral-600" role="status">{isLoading ? "Loading…" : error ? "" : formatCount(total, "entry", "entries")}</p>
        </div>
        {error ? (
          <ErrorState onRetry={() => { startLoading(); setAttempt((current) => current + 1); }} title="The audit log could not be loaded">{error}</ErrorState>
        ) : !isLoading && entries.length === 0 ? (
          <EmptyState action={actionFilter && <Button onClick={() => changeAction("")}>Show all</Button>} className="border-y border-line" drawing={actionFilter ? "search" : "inbox"} title={actionFilter === "VERIFICATION_STATUS_MISMATCH" ? "No security events" : actionFilter ? "No such actions yet" : "Nothing recorded yet"}>
            {!actionFilter && "Administrator actions and security events are listed here."}
          </EmptyState>
        ) : (
          <>
            {/* A security event that the system recorded itself is set apart from administrator actions. */}
            <DataTable caption="Audit log, newest first" columns={columns} loading={isLoading} needs="lg" rowKey={(entry) => entry.id} rowProps={securityProps} rows={entries} rowTone={(entry) => (entry.system ? "danger" : undefined)} />
            {total > 0 && <Pagination disabled={isLoading} onPageChange={changePage} page={page} pageSize={PAGE_SIZE} total={total} />}
            <p className="mt-4 text-code text-neutral-600">Newest first. Times are Mauritius time (MUT, UTC+4).</p>
          </>
        )}
      </Block>
    </div>
  );
}

/** A status mismatch: which certificate, and what the database and the blockchain each say. */
function SecurityDetails({ entry }: { entry: AdminAuditLogEntry }) {
  const certificateUid = entry.certificate?.uid ?? entry.details.certificateUid ?? null;
  const databaseStatus = typeof entry.details.databaseStatus === "string" ? entry.details.databaseStatus : null;
  return (
    <div className="flex flex-col items-start gap-1 text-body-sm">
      {certificateUid ? <ShortId value={certificateUid} what="certificate ID" /> : <span>Unknown certificate</span>}
      <p>
        Database: {databaseStatus ? databaseStatus.charAt(0) + databaseStatus.slice(1).toLowerCase() : "unknown"}
        {" · "}
        Blockchain: {entry.details.onChainRevoked ? "Revoked" : "unknown"}
      </p>
    </div>
  );
}

function AuditDetails({ entry }: { entry: AdminAuditLogEntry }) {
  const { outcome, transactionHash, failure } = entry.details;
  if (!outcome && !transactionHash) return <span className="text-neutral-600 as-list:hidden">—</span>;

  return (
    <div className="flex flex-col items-start gap-1.5">
      {typeof outcome === "string" && (Object.hasOwn(outcomes, outcome)
        ? <StatusPill set="onChain" value={outcomes[outcome as keyof typeof outcomes]} />
        : <span>{outcome.charAt(0) + outcome.slice(1).toLowerCase()}</span>)}
      {typeof transactionHash === "string" && transactionHash && (
        <a className="text-link rounded-sm font-mono text-code font-semibold" href={`${EXPLORER_TX_URL}${transactionHash}`} rel="noreferrer" target="_blank" title={transactionHash}>
          {shortenMiddle(transactionHash, 10, 6)}<span className="sr-only"> (transaction, opens in a new tab)</span>
        </a>
      )}
      {typeof failure === "string" && failure && <p className="text-code text-danger-700">{failure}</p>}
    </div>
  );
}
