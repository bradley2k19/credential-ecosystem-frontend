"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { AttentionRow, AttentionRowSkeleton } from "@/components/ui/AttentionRow";
import { Block, BlockHeader, Figure, Figures } from "@/components/ui/Block";
import { Button } from "@/components/ui/Button";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Accent, PageHeader } from "@/components/ui/PageHeader";
import { Skeleton } from "@/components/ui/states";
import { VerdictPill } from "@/components/VerdictPill";
import { IssuingSetup, WalletStatusRow } from "@/components/WalletStatusCard";
import { useInstitutionProfile } from "@/context/InstitutionProfileContext";
import {
  getInstitutionCorrectionRequests,
  getInstitutionReportSummary,
  getInstitutionVerifications,
  type InstitutionCorrectionRequest,
  type InstitutionReportSummary,
  type InstitutionVerificationRecord,
} from "@/lib/api";
import { formatCount, formatDayShort, formatNumber, formatTime, formatWeekday, numberWord, partOfDay } from "@/lib/format";
import { pendingCorrections } from "@/lib/liveCounts";
import { profileCompleteness } from "@/lib/profileCompleteness";
import { useInstitutionWallet } from "@/lib/useInstitutionWallet";

const arrow = <ArrowRight aria-hidden="true" className="size-4" strokeWidth={2.5} />;

/** One request that is made when the page opens, again when `version` changes, and again on "Try again". */
function useLoaded<Data>(fetchData: () => Promise<Data>, version = 0) {
  const [data, setData] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    void fetchData()
      .then((response) => { if (active) { setData(response); setFailed(false); } })
      .catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [attempt, fetchData, version]);
  return { data, failed: failed && !data, settled: data !== null || failed, retry: () => setAttempt((current) => current + 1) };
}

const fetchPending = () => getInstitutionCorrectionRequests({ status: "pending", limit: 3 });
const fetchLatestChecks = () => getInstitutionVerifications(1, 6);

/** The institution's first page: what needs it today, a few figures, the latest checks, and whether it can issue. */
export function InstitutionOverview() {
  const [now] = useState(() => Date.now());
  const { wallet, isLoading: isWalletLoading, statusError, retry: retryWallet, message, error } = useInstitutionWallet();
  const { profile } = useInstitutionProfile();
  const pending = pendingCorrections.useCount();
  const summary = useLoaded(getInstitutionReportSummary);
  // Read again when the live count changes: a request arrived or was decided.
  const requests = useLoaded(fetchPending, pending);

  const unrecorded = summary.data?.certificates.issueMissingOrFailed ?? 0;
  const missing = profile ? profileCompleteness(profile).filter((item) => !item.done && item.href !== "/institution/dashboard") : [];
  const walletNeedsYou = wallet ? wallet.state !== "ready" && wallet.state !== "waiting_approval" : Boolean(statusError);
  const things = [unrecorded > 0, pending > 0, walletNeedsYou, missing.length > 0].filter(Boolean).length;
  const isReading = isWalletLoading || !summary.settled || !requests.settled;

  return (
    <div className="flex flex-col gap-9">
      <PageHeader
        actions={<ButtonLink className="rounded-none!" href="/institution/certificates" size="xl" variant="primary">Issue a certificate{arrow}</ButtonLink>}
        detail={`${formatWeekday(now)} · ${formatTime(now)}`}
        lines={[
          `${partOfDay(now)}.`,
          isReading ? <>Let’s see what <Accent>needs you.</Accent></>
            : things === 0 ? <>Nothing <Accent>needs you.</Accent></>
            : <>{numberWord(things)} {things === 1 ? "thing" : "things"} <Accent>{things === 1 ? "needs you." : "need you."}</Accent></>,
        ]}
      />

      <ol aria-label="What needs your attention" className="border-b border-line">
        {unrecorded > 0 && (
          <AttentionRow
            action={<ButtonLink className="rounded-none!" href="/institution/certificates" size="lg" variant="primary">Retry on-chain step{arrow}</ButtonLink>}
            tag="Retry"
            title={`${formatCount(unrecorded, "certificate")} ${unrecorded === 1 ? "is" : "are"} saved but not on the public record.`}
            tone="danger"
          >
            Until {unrecorded === 1 ? "it is" : "they are"} recorded, checks say “not yet confirmed”.
          </AttentionRow>
        )}
        {pending > 0 && <PendingRow count={pending} requests={requests.data?.correctionRequests ?? []} />}
        {isWalletLoading ? <AttentionRowSkeleton /> : wallet ? (
          <WalletStatusRow {...wallet} row={2}>
            {error && <Alert className="mt-3" tone="danger">{error}</Alert>}
            {message && <Alert className="mt-3" tone="success">{message}</Alert>}
          </WalletStatusRow>
        ) : (
          <AttentionRow action={<Button className="rounded-none!" onClick={retryWallet} size="lg" variant="primary">Try again</Button>} row={2} tag="Unknown" title="We could not read your issuing authority." tone="neutral"><span role="alert">{statusError}</span></AttentionRow>
        )}
        {missing.length > 0 && (
          <AttentionRow action={<ButtonLink className="rounded-none!" href={missing[0].href} size="lg">{missing[0].action}</ButtonLink>} row={3} tag="Complete" title="Your profile is not complete." tone="neutral">
            Still to do: {missing.map((item) => item.action.replace(/^./, (letter) => letter.toLowerCase())).join(", ")}. It is used on your certificates.
          </AttentionRow>
        )}
      </ol>
      {isReading && <p className="sr-only" role="status">Looking for what needs your attention</p>}

      <KeyFigures {...summary} />

      <div className="grid items-start gap-x-11 gap-y-9 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <LatestChecks />
        {wallet && (
          <IssuingSetup {...wallet}>
            {profile && (
              <p className="flex justify-between gap-4 border-t border-neutral-100 pt-2.5 text-[15px]/[22px]">
                <span className="text-neutral-600">Signatories</span>
                <Link className="text-link rounded-sm font-semibold" href="/institution/profile#signatories">{profile.signatoryCount > 0 ? `${profile.signatoryCount} active` : "Add a signatory"}</Link>
              </p>
            )}
          </IssuingSetup>
        )}
      </div>
    </div>
  );
}

function PendingRow({ count, requests }: { count: number; requests: InstitutionCorrectionRequest[] }) {
  const others = count - requests.length;
  return (
    <AttentionRow
      action={<ButtonLink className="rounded-none!" href={count === 1 && requests[0] ? `/institution/corrections?request=${encodeURIComponent(requests[0].id)}` : "/institution/corrections"} size="lg" variant="primary">{count === 1 ? "Review the request" : "Review the requests"}{arrow}</ButtonLink>}
      data-pending-corrections-card=""
      row={1}
      tag="Reply"
      title={`${count} ${count === 1 ? "request is" : "requests are"} waiting for your decision.`}
    >
      {requests.length > 0 && (
        <ul className="mt-1 flex flex-col gap-0.5 max-md:gap-2.5">
          {requests.map((request) => (
            <li key={request.id}>
              <Link className="text-link rounded-sm font-semibold" href={`/institution/corrections?request=${encodeURIComponent(request.id)}`}>{request.student.fullName}</Link>: {request.certificate.certificateType}, asked on {formatDayShort(request.requestedAt)}
            </li>
          ))}
          {others > 0 && <li>and {formatNumber(others)} more</li>}
        </ul>
      )}
    </AttentionRow>
  );
}

function KeyFigures({ data, failed, retry }: { data: InstitutionReportSummary | null; failed: boolean; retry: () => void }) {
  if (failed) return <p className="flex flex-wrap items-center gap-2 border-t-2 border-charcoal pt-5 text-body text-neutral-600" role="status">The figures could not be loaded. <Button onClick={retry} variant="link">Try again</Button></p>;
  const certificates = data?.certificates;
  const recorded = certificates?.issueConfirmed ?? 0;
  return (
    <Figures aria-label="Figures" role="group">
      <Figure hint="since you joined" label="Certificates issued" loading={!data} value={certificates?.total ?? 0} />
      <Figure hint={certificates?.total ? `${Math.floor((recorded / certificates.total) * 100)}% of them` : "none yet"} label="On the public record" loading={!data} value={recorded} />
      <Figure hint="in the last 30 days" label="Checks" loading={!data} value={data?.verifications.last30Days ?? 0} />
      <Figure hint="by you, with a reason" label="Revoked" loading={!data} value={certificates?.revoked ?? 0} />
    </Figures>
  );
}

function LatestChecks() {
  const { data, failed, retry } = useLoaded(fetchLatestChecks);
  return (
    <Block aria-labelledby="checks-title">
      <BlockHeader aside={<Link className="text-link rounded-sm font-semibold" href="/institution/verifications">See every check</Link>} id="checks-title" title="Latest checks of your certificates" />
      {failed ? (
        <p className="flex flex-wrap items-center gap-2 border-t border-line py-4 text-body text-neutral-600" role="status">The checks could not be loaded. <Button onClick={retry} variant="link">Try again</Button></p>
      ) : !data ? (
        <div className="border-b border-line" role="status"><span className="sr-only">Loading the latest checks</span>{[0, 1, 2, 3].map((row) => <div className="border-t border-line py-4" key={row}><Skeleton className="h-4 w-4/5" /></div>)}</div>
      ) : data.verifications.length === 0 ? (
        <p className="border-y border-line py-4 text-body text-neutral-600">Nobody has checked one of your certificates yet.</p>
      ) : (
        <ul className="border-b border-line">{data.verifications.map((check) => <CheckRow check={check} key={check.id} />)}</ul>
      )}
    </Block>
  );
}

function CheckRow({ check }: { check: InstitutionVerificationRecord }) {
  return (
    <li className="grid items-baseline gap-x-4 gap-y-1 border-t border-line py-3 text-body sm:grid-cols-[6.5rem_minmax(0,1fr)_auto]">
      <span className="font-mono text-code text-neutral-600" title={`${formatDayShort(check.verifiedAt)}, ${formatTime(check.verifiedAt)}`}>{formatDayShort(check.verifiedAt)}</span>
      <span className="wrap-anywhere"><span className="font-semibold">{check.verifiedBy}</span> checked {check.student ? `${check.student.fullName}’s ` : "a "}{check.certificate?.certificateType ?? "certificate"}{check.method === "QR" ? " by QR code" : ""}.</span>
      <span><VerdictPill audience="institution" result={check.result} /></span>
    </li>
  );
}
