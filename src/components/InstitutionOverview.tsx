"use client";

import { clsx } from "clsx";
import { Check, Plus } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { PendingCorrectionsCard } from "@/components/corrections/PendingCorrectionsCard";
import { InstitutionWalletPanel } from "@/components/InstitutionWalletPanel";
import { Button } from "@/components/ui/Button";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Card, CardHeader, PageHeader, StatCard } from "@/components/ui/Card";
import { ErrorState, Skeleton } from "@/components/ui/states";
import { useInstitutionProfile } from "@/context/InstitutionProfileContext";
import { getInstitutionReportSummary, type InstitutionReportSummary } from "@/lib/api";
import { formatNumber } from "@/lib/format";
import { profileCompleteness, type CompletenessItem } from "@/lib/profileCompleteness";

/** The institution's first page: whether it can issue, what waits for it, and a few figures. */
export function InstitutionOverview() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        actions={<ButtonLink href="/institution/certificates" icon={<Plus aria-hidden="true" className="size-4" strokeWidth={2.5} />} variant="primary">Issue a certificate</ButtonLink>}
        description="What needs your attention before you issue."
        title="Overview"
      />
      <InstitutionWalletPanel />
      <div className="grid gap-6 lg:grid-cols-2">
        <PendingCorrectionsCard />
        <ProfileCompletenessCard />
      </div>
      <Figures />
    </div>
  );
}

function ProfileCompletenessCard() {
  const { profile, error, refreshProfile } = useInstitutionProfile();
  const items = profile ? profileCompleteness(profile) : [];
  const done = items.filter((item) => item.done).length;

  return (
    <Card aria-labelledby="profile-title">
      <CardHeader aside={profile && <span className="font-semibold">{done} of {items.length}</span>} id="profile-title" title="Profile completeness" />
      {profile ? (
        <div className="px-6 pb-5 max-md:px-4">
          <div aria-label="Profile completeness" aria-valuemax={items.length} aria-valuemin={0} aria-valuenow={done} aria-valuetext={`${done} of ${items.length} done`} className="h-2 overflow-hidden rounded-full bg-neutral-100" role="progressbar">
            <div className="h-full bg-brand-700" style={{ width: `${(done / items.length) * 100}%` }} />
          </div>
          <ul className="mt-4 flex flex-col gap-2.5 text-body-sm">
            {items.map((item) => <CompletenessRow item={item} key={item.label} />)}
          </ul>
        </div>
      ) : error ? (
        <ErrorState className="m-4 mt-0" onRetry={() => void refreshProfile()} title="We could not load your profile">{error}</ErrorState>
      ) : (
        <div className="flex flex-col gap-4 px-6 pb-6 max-md:px-4" role="status">
          <span className="sr-only">Loading your profile</span>
          <Skeleton className="h-2 w-full" />
          {[0, 1, 2, 3, 4].map((row) => <Skeleton className="h-3.5 w-1/2" key={row} />)}
        </div>
      )}
    </Card>
  );
}

function CompletenessRow({ item }: { item: CompletenessItem }) {
  // The wallet and the verification are settled on this very page, or by the administrator: nowhere to go.
  const isHere = item.href === "/institution/dashboard";
  return (
    <li className="flex gap-2.5">
      {item.done
        ? <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-success-700" strokeWidth={2.5} />
        : <span aria-hidden="true" className="mt-0.5 size-4 shrink-0 rounded-full border-2 border-neutral-300" />}
      <span className={clsx("min-w-0", item.done && "text-neutral-700")}>
        <span className={clsx(!item.done && "font-semibold")}>{item.label}</span>
        <span className="sr-only">{item.done ? " (done)" : " (not done)"}</span>
        {!item.done && <> · {isHere ? item.action.replace("on the Overview page", "in the card above") : <Link className="text-link" href={item.href}>{item.action}</Link>}</>}
      </span>
    </li>
  );
}

function Figures() {
  const [summary, setSummary] = useState<InstitutionReportSummary | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    void getInstitutionReportSummary()
      .then((response) => { if (active) { setSummary(response); setFailed(false); } })
      .catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [attempt]);

  if (failed && !summary) {
    return <p className="flex flex-wrap items-center gap-2 text-body-sm text-neutral-600" role="status">The figures could not be loaded. <Button onClick={() => setAttempt(attempt + 1)} variant="link">Try again</Button></p>;
  }
  const loading = !summary;
  const needingAttention = summary?.certificates.issueMissingOrFailed ?? 0;
  return (
    <section aria-label="Figures" className="grid gap-4 sm:grid-cols-3">
      <StatCard label="Certificates issued" loading={loading} value={formatNumber(summary?.certificates.total ?? 0)} />
      <StatCard
        hint={needingAttention > 0 ? <Link className="text-link" href="/institution/certificates">Retry on-chain step</Link> : "Nothing to do"}
        label="Needing attention"
        loading={loading}
        tone={needingAttention > 0 ? "danger" : "default"}
        value={formatNumber(needingAttention)}
      />
      <StatCard label="Verifications, last 30 days" loading={loading} value={formatNumber(summary?.verifications.last30Days ?? 0)} />
    </section>
  );
}
