"use client";

import { RotateCw } from "lucide-react";
import { useMemo, useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Block, BlockHeader } from "@/components/ui/Block";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { FilterChips } from "@/components/ui/FilterChips";
import { Pagination } from "@/components/ui/Pagination";
import { SearchInput } from "@/components/ui/SearchInput";
import { EmptyState } from "@/components/ui/states";
import { StatusPill } from "@/components/ui/StatusPill";
import type { BlockchainTxType, CertificateRecord, OnChainTransactionSummary } from "@/lib/api";
import { formatCount, formatDateShort } from "@/lib/format";
import { EXPLORER_TX_URL } from "@/lib/onChain";
import { matchesWords } from "@/lib/useStudentList";

const PAGE_SIZE = 20;

export type ChainState = "confirmed" | "pending" | "failed" | "missing";

export function chainState(transaction: OnChainTransactionSummary | null | undefined): ChainState {
  if (!transaction) return "missing";
  if (transaction.status === "CONFIRMED") return "confirmed";
  if (transaction.status === "FAILED") return "failed";
  return "pending";
}

/** The on-chain step that matters for a certificate: issuance until it's confirmed, then revocation once revoked. */
export function currentChainStep(certificate: CertificateRecord): { txType: BlockchainTxType; state: ChainState; txHash?: string } {
  const issue = certificate.onChain?.issue;
  if (chainState(issue) !== "confirmed" || certificate.status !== "REVOKED") {
    return { txType: "ISSUE", state: chainState(issue), txHash: issue?.txHash };
  }
  const revoke = certificate.onChain?.revoke;
  return { txType: "REVOKE", state: chainState(revoke), txHash: revoke?.txHash };
}

const needsAttention = (certificate: CertificateRecord) => ["missing", "failed"].includes(currentChainStep(certificate).state);

const revocationNotes: Record<ChainState, string> = { confirmed: "Revocation confirmed", pending: "Revocation pending", failed: "Revocation failed", missing: "Revocation not recorded" };

type Filter = "all" | "attention" | "revoked";

interface RowHandlers {
  /** Something is being signed or saved: only one at a time. */
  isBusy: boolean;
  checkingStatusId: string;
  onPreview: (certificate: CertificateRecord) => void;
  onRetry: (certificate: CertificateRecord) => void;
  onCheckStatus: (certificate: CertificateRecord) => void;
  onRevoke: (certificate: CertificateRecord) => void;
}

function certificateColumns({ isBusy, checkingStatusId, onPreview, onRetry, onCheckStatus, onRevoke }: RowHandlers): Column<CertificateRecord>[] {
  return [
    {
      id: "student", header: "Student", className: "wrap-anywhere as-table:min-w-36",
      cell: (certificate) => <><span className="text-[18px]/6 font-semibold">{certificate.student.fullName}</span><span className="block font-mono text-code text-neutral-600">{certificate.student.studentNumber}</span></>,
    },
    {
      id: "certificate", header: "Certificate", className: "wrap-anywhere as-table:min-w-36",
      cell: (certificate) => <>{certificate.certificateType}<span className="block text-body-sm text-neutral-600">{certificate.programName}</span></>,
    },
    { id: "issued", header: "Issued", className: "whitespace-nowrap as-table:font-mono as-table:text-code/[22px]", cell: (certificate) => <><span className="text-body-sm text-neutral-600 as-table:hidden">Issued </span>{formatDateShort(certificate.issueDate)}</> },
    { id: "status", header: "Status", className: "as-list:basis-auto!", cell: (certificate) => <StatusPill set="certificate" value={certificate.status === "ACTIVE" ? "active" : "revoked"} /> },
    {
      id: "record", header: "Public record", className: "as-list:basis-auto!",
      cell: (certificate) => {
        const step = currentChainStep(certificate);
        return (
          <span className="flex gap-1 as-list:flex-wrap as-list:items-center as-list:gap-x-3 as-table:flex-col as-table:items-start">
            <StatusPill data-chain-state={step.state} set="onChain" value={step.txType === "ISSUE" ? step.state : "confirmed"} />
            {step.txType === "REVOKE" && <span className={step.state === "confirmed" ? "text-code text-neutral-600" : "text-code font-semibold text-warning-700"}>{revocationNotes[step.state]}</span>}
            {step.txHash && <a className="text-link rounded-sm text-code font-semibold as-list:py-1.5" href={`${EXPLORER_TX_URL}${step.txHash}`} rel="noreferrer" target="_blank">Transaction<span className="sr-only"> of {certificate.student.fullName}’s certificate (opens in a new tab)</span></a>}
          </span>
        );
      },
    },
    // The name frozen at issuance; certificates issued before templates existed have none.
    { id: "template", header: "Template", className: "text-body-sm/[22px] text-neutral-700 as-list:hidden", cell: (certificate) => certificate.templateName || <span className="text-neutral-600">Before templates</span> },
    {
      id: "actions", header: "Actions", headerHidden: true, align: "end",
      cell: (certificate) => {
        const { state } = currentChainStep(certificate);
        const whose = <span className="sr-only"> {certificate.student.fullName}’s {certificate.certificateType}</span>;
        return (
          <span className="flex flex-wrap gap-2 as-table:justify-end">
            {(state === "missing" || state === "failed") && <Button disabled={isBusy} onClick={() => onRetry(certificate)} size="sm" variant="primary"><span>Retry on-chain step{whose}</span></Button>}
            {state === "pending" && <Button disabled={Boolean(checkingStatusId)} loading={checkingStatusId === certificate.id} loadingText="Checking…" onClick={() => onCheckStatus(certificate)} size="sm"><span>Check status{whose}</span></Button>}
            <Button onClick={() => onPreview(certificate)} size="sm"><span>Preview{whose}</span></Button>
            {certificate.status === "ACTIVE" && <Button className="text-danger-700!" disabled={isBusy} onClick={() => onRevoke(certificate)} size="sm" variant="ghost"><span>Revoke{whose}</span></Button>}
          </span>
        );
      },
    },
  ];
}

/** The newest certificates, with what can be done about each. The service returns at most 100 of them. */
export function IssuedCertificates({ certificates, total, error, isRefreshing, onRefresh, ...handlers }: RowHandlers & {
  certificates: CertificateRecord[];
  /** How many the institution has issued in all. */
  total: number;
  error: string;
  isRefreshing: boolean;
  onRefresh: () => void;
}) {
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const attention = useMemo(() => certificates.filter(needsAttention), [certificates]);
  const revoked = useMemo(() => certificates.filter((certificate) => certificate.status === "REVOKED"), [certificates]);
  const chosen = filter === "attention" ? attention : filter === "revoked" ? revoked : certificates;
  const rows = chosen.filter((certificate) => matchesWords(`${certificate.student.fullName} ${certificate.student.studentNumber} ${certificate.certificateType} ${certificate.programName}`, search));
  const shownPage = Math.min(page, Math.max(1, Math.ceil(rows.length / PAGE_SIZE)));

  return (
    <Block aria-labelledby="issued-title">
      <BlockHeader
        aside={<Button icon={<RotateCw aria-hidden="true" className="size-4" />} loading={isRefreshing} loadingText="Refreshing…" onClick={onRefresh} size="sm">Refresh list</Button>}
        id="issued-title"
        title="Issued certificates"
      />
      {error && <Alert className="mb-4" tone="danger">{error}</Alert>}
      {certificates.length === 0 ? (
        <EmptyState className="border-y border-line" drawing="certificate" title="No certificates issued yet">Your first one appears here, with its public record.</EmptyState>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3 pb-5">
            <FilterChips
              label="Show"
              onChange={(next) => { setFilter(next); setPage(1); }}
              options={[{ value: "all", label: "All", count: certificates.length }, { value: "attention", label: "Needs attention", count: attention.length }, { value: "revoked", label: "Revoked", count: revoked.length }]}
              value={filter}
            />
            <SearchInput className="max-w-[360px] flex-1 basis-64 md:ml-auto" label="Search issued certificates" onValueChange={(next) => { setSearch(next); setPage(1); }} placeholder="Student, number or programme" value={search} />
          </div>
          {rows.length === 0 ? (
            <EmptyState action={<Button onClick={() => { setSearch(""); setFilter("all"); }}>Show all</Button>} className="border-y border-line" drawing="search" title={search ? `Nothing matches “${search.trim()}”` : filter === "attention" ? "Nothing needs your attention" : "No revoked certificates"} />
          ) : (
            <>
              <DataTable
                caption="Issued certificates, newest first"
                columns={certificateColumns(handlers)}
                needs="lg"
                rowKey={(certificate) => certificate.id}
                rowProps={(certificate) => ({ "data-certificate-row": certificate.id })}
                rows={rows.slice((shownPage - 1) * PAGE_SIZE, shownPage * PAGE_SIZE)}
              />
              <Pagination onPageChange={setPage} page={shownPage} pageSize={PAGE_SIZE} total={rows.length} />
            </>
          )}
          {total > certificates.length && <p className="text-body-sm text-neutral-600">The {formatCount(certificates.length, "newest certificate")} of {formatCount(total, "certificate")}. The CSV on the Reports page has all of them.</p>}
        </>
      )}
    </Block>
  );
}
