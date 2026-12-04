"use client";

import { clsx } from "clsx";
import { Check, Plus } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Block, BlockHeader, Figure, Figures } from "@/components/ui/Block";
import { Button } from "@/components/ui/Button";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { PageHeader } from "@/components/ui/PageHeader";
import { ErrorState, Skeleton } from "@/components/ui/states";
import { WalletStatusCard, WalletStatusSkeleton } from "@/components/WalletStatusCard";
import { useInstitutionProfile } from "@/context/InstitutionProfileContext";
import { getInstitutionCorrectionRequests, getInstitutionReportSummary } from "@/lib/api";
import { formatDayShort, formatNumber } from "@/lib/format";
import { pendingCorrections } from "@/lib/liveCounts";
import { profileCompleteness } from "@/lib/profileCompleteness";
import { useInstitutionWallet } from "@/lib/useInstitutionWallet";

/** One request that is made when the page opens, again when `version` changes, and again on "Try again". */
function useLoaded<Data>(fetchData: () => Promise<Data>, version = 0) {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    void fetchData()
      .then((response) => { if (active) { setData(response); setError(""); } })
      .catch((loadError: unknown) => { if (active) setError(loadError instanceof Error ? loadError.message : "Please try again."); });
    return () => { active = false; };
  }, [attempt, fetchData, version]);
  return { data, error: data ? "" : error, retry: () => setAttempt((current) => current + 1) };
}

const fetchPending = () => getInstitutionCorrectionRequests({ status: "pending", limit: 3 });

/** The institution's first page: whether it can issue, what waits for it, and a few figures. */
export function InstitutionOverview() {
  return (
    <div className="flex flex-col gap-10">
      <PageHeader
        actions={<ButtonLink className="rounded-none!" href="/institution/certificates" icon={<Plus aria-hidden="true" className="size-4" strokeWidth={2.5} />} size="lg" variant="primary">Issue a certificate</ButtonLink>}
        title="Overview"
      />
      <Wallet />
      <div className="grid items-start gap-x-14 gap-y-10 lg:grid-cols-2">
        <PendingCorrections />
        <ProfileCompleteness />
      </div>
      <KeyFigures />
    </div>
  );
}

function Wallet() {
  const { wallet, isLoading, statusError, retry, message, error } = useInstitutionWallet();
  if (isLoading) return <WalletStatusSkeleton />;
  if (!wallet) return <ErrorState onRetry={retry} title="We could not read your issuing authority">{statusError}</ErrorState>;
  return (
    <WalletStatusCard {...wallet}>
      {error && <Alert tone="danger">{error}</Alert>}
      {message && <Alert tone="success">{message}</Alert>}
    </WalletStatusCard>
  );
}

/** How many correction requests wait for a decision, and the newest of them. */
function PendingCorrections() {
  const pending = pendingCorrections.useCount();
  // Read again when the live count changes: a request arrived or was decided.
  const { data, error, retry } = useLoaded(fetchPending, pending);
  return (
    <Block aria-labelledby="corrections-title" data-pending-corrections-card="">
      <BlockHeader
        aside={<Link className="text-link rounded-sm font-semibold" href="/institution/corrections">{pending > 0 ? `View all ${formatNumber(pending)}` : "View all"}</Link>}
        description={pending > 0 ? `${formatNumber(pending)} ${pending === 1 ? "request is" : "requests are"} waiting for your decision.` : undefined}
        id="corrections-title"
        title="Pending corrections"
      />
      {error ? (
        <ErrorState onRetry={retry} title="We could not load the requests">{error}</ErrorState>
      ) : !data ? (
        <div className="border-b border-line" role="status">
          <span className="sr-only">Loading correction requests</span>
          {[0, 1, 2].map((row) => <div className="flex flex-col gap-2.5 border-t border-line py-4" key={row}><Skeleton className="h-4 w-1/2" /><Skeleton className="h-3 w-2/3" /></div>)}
        </div>
      ) : data.correctionRequests.length === 0 ? (
        <p className="border-y border-line py-4 text-[15px]/[23px] text-neutral-700">No corrections are waiting. When a student asks for one it appears here, and you get a notification.</p>
      ) : (
        <ul className="border-b border-line">
          {data.correctionRequests.map((request) => (
            <li className="border-t border-line" key={request.id}>
              <Link className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 py-3.5 text-[15px]/[22px] hover:bg-paper-2/60" href={`/institution/corrections?request=${encodeURIComponent(request.id)}`}>
                <span className="min-w-0 flex-1 basis-48 wrap-anywhere">
                  <span className="block text-[17px]/6 font-semibold">{request.student.fullName}</span>
                  <span className="text-neutral-700">{request.certificate.certificateType} · {request.certificate.programName}</span>
                </span>
                <span className="font-mono text-code text-neutral-600">{formatDayShort(request.requestedAt)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Block>
  );
}

/** What is used on certificates and still missing. A nudge: nothing is blocked while something is open. */
function ProfileCompleteness() {
  const { profile, error, refreshProfile } = useInstitutionProfile();
  const items = profile ? profileCompleteness(profile) : [];
  const done = items.filter((item) => item.done).length;
  // The wallet and the verification are settled above, or by the administrator: the link goes to what can be done there.
  const next = items.find((item) => !item.done && item.href !== "/institution/dashboard");
  return (
    <Block aria-labelledby="profile-title">
      <BlockHeader aside={profile && <span className="font-semibold tabular-nums">{done} of {items.length}</span>} id="profile-title" title="Profile completeness" />
      {profile ? (
        <>
          <div aria-label="Profile completeness" aria-valuemax={items.length} aria-valuemin={0} aria-valuenow={done} aria-valuetext={`${done} of ${items.length} done`} className="h-2 bg-paper-2" role="progressbar">
            <div className="h-full bg-charcoal" style={{ width: `${(done / items.length) * 100}%` }} />
          </div>
          <ul className="mt-4 flex flex-col gap-3 text-[15px]/[22px]">
            {items.map((item) => (
              <li className="flex gap-2.5" key={item.label}>
                {item.done
                  ? <Check aria-hidden="true" className="mt-0.5 size-[18px] shrink-0 text-success-700" strokeWidth={2.5} />
                  : <span aria-hidden="true" className="mt-0.5 size-[18px] shrink-0 rounded-full border-2 border-neutral-300" />}
                <span className={clsx("min-w-0 wrap-anywhere", item.done ? "text-neutral-700" : "font-semibold")}>
                  {item.done ? item.label : item.action.replace("on the Overview page", "above")}
                  <span className="sr-only">{item.done ? " (done)" : " (not done)"}</span>
                </span>
              </li>
            ))}
          </ul>
          <Link className="text-link mt-5 inline-block rounded-sm text-[15px]/[22px] font-semibold" href={next?.href ?? "/institution/profile"}>Go to profile</Link>
        </>
      ) : error ? (
        <ErrorState onRetry={() => void refreshProfile()} title="We could not load your profile">{error}</ErrorState>
      ) : (
        <div className="flex flex-col gap-4" role="status">
          <span className="sr-only">Loading your profile</span>
          <Skeleton className="h-2 w-full" />
          {[0, 1, 2, 3, 4].map((row) => <Skeleton className="h-3.5 w-1/2" key={row} />)}
        </div>
      )}
    </Block>
  );
}

function KeyFigures() {
  const { data, error, retry } = useLoaded(getInstitutionReportSummary);
  if (error) return <p className="flex flex-wrap items-center gap-2 border-t-2 border-charcoal pt-5 text-body text-neutral-600" role="status">The figures could not be loaded. <Button onClick={retry} variant="link">Try again</Button></p>;
  const needingAttention = data?.certificates.issueMissingOrFailed ?? 0;
  return (
    <Figures aria-label="Figures" role="group">
      <Figure label="Certificates issued" loading={!data} value={data?.certificates.total ?? 0} />
      <Figure
        hint={needingAttention > 0 ? <Link className="text-link rounded-sm font-semibold" href="/institution/certificates">Retry on-chain step</Link> : "Nothing to do"}
        label="Needing attention"
        loading={!data}
        tone={needingAttention > 0 ? "danger" : "default"}
        value={needingAttention}
      />
      <Figure label="Verifications, last 30 days" loading={!data} value={data?.verifications.last30Days ?? 0} />
    </Figures>
  );
}
