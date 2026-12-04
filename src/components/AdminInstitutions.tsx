"use client";

import { BadgeCheck, BadgeX, ExternalLink, KeyRound, ShieldOff } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { AssetImage } from "@/components/AssetImage";
import { Alert } from "@/components/ui/Alert";
import { Aside, Block } from "@/components/ui/Block";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { ConfirmDialog, Dialog } from "@/components/ui/Dialog";
import { FilterChips } from "@/components/ui/FilterChips";
import { Accent, PageHeader } from "@/components/ui/PageHeader";
import { Pagination } from "@/components/ui/Pagination";
import { SearchInput } from "@/components/ui/SearchInput";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { StatusPill } from "@/components/ui/StatusPill";
import { Stepper, type Step } from "@/components/ui/Stepper";
import {
  getAdminInstitutions,
  grantAdminInstitutionIssuer,
  revokeAdminInstitutionIssuer,
  setAdminInstitutionVerification,
  type AdminInstitution,
  type AdminInstitutionFilters,
} from "@/lib/api";
import { formatCount, formatDay, formatNumber, shortenMiddle } from "@/lib/format";
import { EXPLORER_TX_URL } from "@/lib/onChain";

const PAGE_SIZE = 20;

type ActionKind = "verify" | "unverify" | "grant" | "revoke";
type ActionPhase = "confirm" | "running" | "done" | "pending" | "error";

interface PendingAction {
  kind: ActionKind;
  institution: AdminInstitution;
  phase: ActionPhase;
  message: string;
  transactionHash: string;
}

/** Why "Grant issuer access" is unavailable, or "" when it can be used. */
function grantBlocker(institution: AdminInstitution) {
  if (!institution.isVerified && !institution.walletAddress) return "Verify the institution, and wait for it to link a wallet.";
  if (!institution.isVerified) return "Verify the institution first.";
  if (!institution.walletAddress) return "The institution has no linked wallet yet.";
  if (institution.isIssuer === null) return "The issuer status could not be read from the blockchain.";
  return "";
}

const issuerStatus = (institution: AdminInstitution) =>
  !institution.walletAddress ? "no_wallet" : institution.isIssuer === true ? "approved" : institution.isIssuer === false ? "not_approved" : "unknown";

function institutionColumns(onAction: (kind: ActionKind, institution: AdminInstitution) => void, onRefresh: () => void): Column<AdminInstitution>[] {
  return [
    {
      id: "name", header: "Institution", className: "wrap-anywhere md:max-w-[280px]",
      cell: (institution) => (
        <div className="flex items-start gap-3">
          {/* Decorative: the name sits right next to it. */}
          {institution.logoUrl && <AssetImage alt="" className="mt-0.5 size-8 shrink-0 object-contain" path={institution.logoUrl} />}
          <div className="min-w-0">
            <span className="text-[18px]/6 font-semibold">{institution.name}</span>
            {institution.contactEmail && <span className="block text-body-sm break-all text-neutral-600">{institution.contactEmail}</span>}
          </div>
        </div>
      ),
    },
    { id: "number", header: "Registration no.", className: "font-mono text-code/[22px] whitespace-nowrap", cell: (institution) => institution.registrationNumber },
    { id: "verified", header: "Verification", className: "max-md:basis-auto!", cell: (institution) => <StatusPill set="institution" value={institution.isVerified ? "verified" : "awaiting"} /> },
    {
      id: "issuer", header: "Issuer status", className: "max-md:basis-auto!",
      cell: (institution) => (
        <span className="flex flex-col items-start gap-1">
          <StatusPill set="issuer" value={issuerStatus(institution)} />
          {institution.walletAddress && <span className="font-mono text-code text-neutral-600" title={institution.walletAddress}>{shortenMiddle(institution.walletAddress, 6, 4)}</span>}
        </span>
      ),
    },
    { id: "issued", header: "Issued", align: "end", className: "tabular-nums", cell: (institution) => <><span className="text-neutral-600 md:hidden">Certificates issued: </span>{formatNumber(institution.certificatesIssued)}</> },
    {
      id: "actions", header: "Actions", headerHidden: true, align: "end",
      cell: (institution) => {
        const blocker = grantBlocker(institution);
        const reasonId = `institution-action-reason-${institution.id}`;
        const whose = <span className="sr-only">: {institution.name}</span>;
        return (
          <div className="flex flex-col gap-1.5 md:items-end">
            <div className="flex flex-wrap gap-2 md:justify-end">
              <Button onClick={() => onAction(institution.isVerified ? "unverify" : "verify", institution)} size="sm" variant={institution.isVerified ? "secondary" : "primary"}><span>{institution.isVerified ? "Unverify" : "Verify"}{whose}</span></Button>
              {institution.isIssuer === true
                ? <Button className="text-danger-700!" onClick={() => onAction("revoke", institution)} size="sm"><span>Revoke issuer access{whose}</span></Button>
                : institution.walletAddress && institution.isIssuer === null
                  ? <Button aria-describedby={reasonId} onClick={onRefresh} size="sm"><span>Check again{whose}</span></Button>
                  : <Button aria-describedby={blocker ? reasonId : undefined} disabled={Boolean(blocker)} onClick={() => onAction("grant", institution)} size="sm" variant={blocker ? "secondary" : "primary"}><span>Grant issuer access{whose}</span></Button>}
            </div>
            {blocker && <p className="text-code text-neutral-600 md:max-w-64 md:text-right" id={reasonId}>{blocker}</p>}
          </div>
        );
      },
    },
  ];
}

type VerifiedFilter = NonNullable<AdminInstitutionFilters["verified"]>;

export function AdminInstitutions({ initialVerified = "" }: { initialVerified?: VerifiedFilter }) {
  const [institutions, setInstitutions] = useState<AdminInstitution[]>([]);
  const [filters, setFilters] = useState<{ verified: VerifiedFilter; search: string }>({ verified: initialVerified, search: "" });
  const [searchInput, setSearchInput] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [action, setAction] = useState<PendingAction | null>(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    void getAdminInstitutions(page, PAGE_SIZE, filters)
      .then((response) => {
        if (!active) return;
        setInstitutions(response.institutions);
        setTotal(response.pagination.total);
      })
      .catch((requestError: unknown) => {
        if (active) setError(requestError instanceof Error ? requestError.message : "Institutions could not be loaded.");
      })
      .finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, [filters, page, reloadKey]);

  function startLoading() {
    setIsLoading(true);
    setError("");
  }

  function changePage(nextPage: number) {
    startLoading();
    setPage(nextPage);
  }

  function changeFilters(next: Partial<typeof filters>) {
    startLoading();
    setFilters((current) => ({ ...current, ...next }));
    setPage(1);
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    changeFilters({ search: searchInput.trim() });
  }

  function clearFilters() {
    setSearchInput("");
    changeFilters({ verified: "", search: "" });
  }

  // Reloads the current page without blanking the table, so updated badges replace the old ones in place.
  function refreshTable() {
    setError("");
    setReloadKey((key) => key + 1);
  }

  function openAction(kind: ActionKind, institution: AdminInstitution) {
    setNotice("");
    setAction({ kind, institution, phase: "confirm", message: "", transactionHash: "" });
  }

  async function runAction() {
    if (!action) return;
    const { kind, institution } = action;
    setAction({ ...action, phase: "running", message: kind === "grant" || kind === "revoke" ? "Sending the transaction from the administrator wallet and waiting for it to be mined..." : "Saving..." });

    try {
      if (kind === "verify" || kind === "unverify") {
        await setAdminInstitutionVerification(institution.id, kind === "verify");
        setNotice(kind === "verify" ? `${institution.name} is now verified.` : `${institution.name} is now unverified.`);
        setAction(null);
      } else {
        const result = kind === "grant" ? await grantAdminInstitutionIssuer(institution.id) : await revokeAdminInstitutionIssuer(institution.id);
        if (result.status === "PENDING") {
          setAction({ ...action, phase: "pending", message: "The network has not confirmed it yet. This is usually temporary. You can close this: refresh the list in a minute to see the final status.", transactionHash: result.transactionHash });
        } else {
          setAction({ ...action, phase: "done", message: kind === "grant" ? `${institution.name} can issue certificates now.` : `${institution.name} can no longer issue certificates.`, transactionHash: result.transactionHash });
        }
      }
    } catch (requestError) {
      setAction({ ...action, phase: "error", message: requestError instanceof Error ? requestError.message : "The action could not be completed.", transactionHash: "" });
    } finally {
      refreshTable();
    }
  }

  const hasFilters = Boolean(filters.verified || filters.search);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader description="Verify institutions, and decide which of them may issue certificates on the blockchain." lines={["Who can issue,", <>and <Accent>who cannot.</Accent></>]} />
      {notice && <Alert tone="success">{notice}</Alert>}
      <Block>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-4 pt-4 pb-6">
          <FilterChips
            label="Verification"
            onChange={(verified) => changeFilters({ verified })}
            options={[{ value: "", label: "All" }, { value: "false", label: "Awaiting verification" }, { value: "true", label: "Verified" }]}
            value={filters.verified}
          />
          <form className="flex min-w-0 flex-1 basis-72 gap-2 md:ml-auto md:max-w-md" onSubmit={handleSearch} role="search">
            <SearchInput className="min-w-0 flex-1" label="Search by name or registration number" onValueChange={(value) => { setSearchInput(value); if (!value && filters.search) changeFilters({ search: "" }); }} placeholder="Name or registration number" value={searchInput} />
            <Button type="submit">Search</Button>
          </form>
          <p className="mono-label basis-full text-neutral-600" role="status">{isLoading ? "Loading…" : error ? "" : formatCount(total, "institution")}</p>
        </div>
        {error ? (
          <ErrorState onRetry={() => { startLoading(); setReloadKey((key) => key + 1); }} title="The institutions could not be loaded">{error}</ErrorState>
        ) : !isLoading && institutions.length === 0 ? (
          hasFilters
            ? <EmptyState action={<Button onClick={clearFilters}>Clear filters</Button>} className="border-y border-line" drawing="search" title={filters.search ? `No institutions match “${filters.search}”` : filters.verified === "false" ? "No institution is waiting" : "No institutions match this filter"} />
            : <EmptyState className="border-y border-line" drawing="inbox" title="No institutions yet">They appear here as soon as they register.</EmptyState>
        ) : (
          <>
            <DataTable caption="Institutions" columns={institutionColumns(openAction, refreshTable)} loading={isLoading} minWidth={980} rowKey={(institution) => institution.id} rowProps={(institution) => ({ "data-institution-row": institution.id })} rows={institutions} />
            {total > 0 && <Pagination disabled={isLoading} onPageChange={changePage} page={page} pageSize={PAGE_SIZE} total={total} />}
          </>
        )}
      </Block>
      <Aside><strong className="font-semibold text-neutral-900">Unknown</strong> means we could not read the issuer status from the blockchain just now. It does not mean the institution lost its access.</Aside>

      {action && <ActionDialog action={action} onClose={() => setAction(null)} onConfirm={() => void runAction()} onRefresh={refreshTable} />}
    </div>
  );
}

const dialogCopy: Record<ActionKind, { title: (name: string) => string; willHappen: (institution: AdminInstitution) => string; willNotHappen: (institution: AdminInstitution) => string; note?: string; confirm: string; working: string; tone: "default" | "danger"; icon: typeof BadgeCheck }> = {
  verify: {
    title: (name) => `Verify ${name}?`,
    willHappen: () => "the institution is marked as verified and can then be approved to issue.",
    willNotHappen: () => "it cannot issue yet. Granting issuer access is a separate step.",
    note: "Check the registration number against the official register before you continue.",
    confirm: "Verify institution", working: "Saving…", tone: "default", icon: BadgeCheck,
  },
  unverify: {
    title: (name) => `Unverify ${name}?`,
    willHappen: (institution) => institution.isIssuer ? "only the verified mark is removed." : "the verified mark is removed. It has to be verified again before it can be granted issuer access.",
    willNotHappen: (institution) => institution.isIssuer ? "it keeps its issuer access on the blockchain until you revoke it separately." : "its account, students and certificates stay as they are.",
    confirm: "Unverify institution", working: "Saving…", tone: "danger", icon: BadgeX,
  },
  grant: {
    title: (name) => `Grant issuer access to ${name}?`,
    willHappen: (institution) => `a blockchain transaction from the administrator wallet allows ${institution.walletAddress ?? "the institution's wallet"} to issue and revoke certificates. It can take up to a minute to confirm.`,
    willNotHappen: () => "nothing is issued by it. The institution still signs each certificate itself.",
    confirm: "Grant issuer access", working: "Sending…", tone: "default", icon: KeyRound,
  },
  revoke: {
    title: (name) => `Revoke issuer access from ${name}?`,
    willHappen: () => "a blockchain transaction removes its issuer role. It can no longer issue certificates, or revoke existing ones on the blockchain.",
    willNotHappen: (institution) => `the ${formatCount(institution.certificatesIssued, "certificate")} it has issued stay${institution.certificatesIssued === 1 ? "s" : ""} valid and verifiable.`,
    confirm: "Revoke issuer access", working: "Sending…", tone: "danger", icon: ShieldOff,
  },
};

function ActionDialog({ action, onConfirm, onClose, onRefresh }: { action: PendingAction; onConfirm: () => void; onClose: () => void; onRefresh: () => void }) {
  const { institution, kind, phase } = action;
  const copy = dialogCopy[kind];
  const Icon = copy.icon;
  const isOnChain = kind === "grant" || kind === "revoke";

  // The question. Saving the verified mark happens in it; a blockchain transaction is followed in its own dialog.
  if (phase === "confirm" || !isOnChain) {
    return (
      <ConfirmDialog
        cancelLabel="Cancel"
        confirmLabel={copy.confirm}
        confirmingLabel={copy.working}
        description={<>Registration number <span className="font-mono text-code">{institution.registrationNumber}</span>, registered {formatDay(institution.createdAt)}.</>}
        error={phase === "error" ? action.message : undefined}
        icon={<Icon />}
        isBusy={phase === "running"}
        onClose={onClose}
        onConfirm={onConfirm}
        testId="admin-action-dialog"
        title={copy.title(institution.name)}
        tone={copy.tone}
        willHappen={copy.willHappen(institution)}
        willNotHappen={copy.willNotHappen(institution)}
      >
        {copy.note && <Alert live="off" tone="warning">{copy.note}</Alert>}
      </ConfirmDialog>
    );
  }

  const at = phase === "done" ? 3 : phase === "pending" ? 1 : 0;
  const state = (index: number): Step["state"] => index < at ? "done" : index > at ? "todo" : phase === "error" ? "failed" : "current";
  const steps: Step[] = [
    { id: "sent", title: at > 0 ? "Sent from the administrator wallet" : phase === "error" ? "The transaction did not go through" : "Sending from the administrator wallet", detail: phase === "running" ? "It can take up to a minute." : undefined, state: state(0) },
    { id: "network", title: phase === "pending" ? "Submitted, still pending" : at > 1 ? "Confirmed by the network" : "Waiting for the network", state: state(1) },
    {
      id: "done", title: kind === "grant" ? "Issuer access granted" : "Issuer access revoked", state: state(2),
      detail: action.transactionHash && (
        <a className="text-link rounded-sm font-semibold" href={`${EXPLORER_TX_URL}${action.transactionHash}`} rel="noreferrer" target="_blank">
          Transaction <span className="font-mono" title={action.transactionHash}>{shortenMiddle(action.transactionHash, 6, 4)}</span> <ExternalLink aria-hidden="true" className="inline size-3.5 align-[-2px]" /><span className="sr-only"> (opens in a new tab)</span>
        </a>
      ),
    },
  ];
  const running = phase === "running";
  return (
    <Dialog
      description={<>{institution.name}{institution.walletAddress && <> · wallet <span className="font-mono" title={institution.walletAddress}>{shortenMiddle(institution.walletAddress, 6, 4)}</span></>}</>}
      footer={(
        <>
          {phase === "pending" && <Button onClick={onRefresh}>Refresh status</Button>}
          <Button loading={running} loadingText="Waiting for the blockchain…" onClick={onClose} variant="primary">Close</Button>
        </>
      )}
      // Escape must not abandon an action that is still running.
      isBusy={running}
      onClose={onClose}
      size="sm"
      testId="admin-action-dialog"
      title={copy.confirm}
    >
      <div className="flex flex-col gap-4">
        <Stepper label="Progress" steps={steps} />
        {action.message && (running ? <p className="sr-only" role="status">{action.message}</p> : <Alert live={phase === "error" ? "alert" : "status"} tone={phase === "error" ? "danger" : phase === "done" ? "success" : "warning"}>{action.message}</Alert>)}
      </div>
    </Dialog>
  );
}
