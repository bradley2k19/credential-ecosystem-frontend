"use client";

import { ArrowRight, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AttentionRow, AttentionRowSkeleton } from "@/components/ui/AttentionRow";
import { Figure, Figures } from "@/components/ui/Block";
import { Button } from "@/components/ui/Button";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Accent, PageHeader } from "@/components/ui/PageHeader";
import { ErrorState } from "@/components/ui/states";
import { StatusPill } from "@/components/ui/StatusPill";
import { getAdminAuditLogs, getAdminInstitutions, getAdminOverview, type AdminAuditLog, type AdminInstitution, type AdminOverview as AdminOverviewData } from "@/lib/api";
import { formatCount, formatDay, formatMoment, formatNumber, numberWord } from "@/lib/format";

const SHOWN = 5;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const AWAITING_PATH = "/admin/institutions?verified=false";

/** The platform today: who waits for a decision, whether something is wrong, and a few totals. */
export function AdminOverview() {
  const [now] = useState(() => Date.now());
  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [error, setError] = useState("");
  // The institutions that wait, and the newest security events. The page is complete without either.
  const [waiting, setWaiting] = useState<AdminInstitution[] | null>(null);
  const [waitingFailed, setWaitingFailed] = useState(false);
  const [events, setEvents] = useState<AdminAuditLog[]>([]);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    void getAdminOverview()
      .then((response) => { if (active) setOverview(response); })
      .catch((requestError: unknown) => {
        if (active) setError(requestError instanceof Error ? requestError.message : "The overview could not be loaded.");
      });
    void getAdminInstitutions(1, SHOWN, { verified: "false" })
      .then((response) => { if (active) setWaiting(response.institutions.filter((institution) => !institution.isVerified)); })
      .catch(() => { if (active) setWaitingFailed(true); });
    void getAdminAuditLogs(1, 20, "VERIFICATION_STATUS_MISMATCH")
      .then((response) => { if (active) setEvents(response.auditLogs.filter((entry) => entry.system && now - Date.parse(entry.createdAt) < WEEK_MS)); })
      .catch(() => undefined);
    return () => { active = false; };
  }, [attempt, now]);

  function retry() {
    setError("");
    setWaitingFailed(false);
    setAttempt((current) => current + 1);
  }

  const count = overview?.institutions.awaitingVerification ?? 0;
  const isOne = count <= 1;
  return (
    <div className="flex flex-col gap-9">
      <PageHeader
        actions={<Link className="text-link self-end rounded-sm text-body font-semibold max-md:py-2" href="/admin/institutions">See all institutions</Link>}
        detail="the platform today"
        lines={overview
          ? [`${numberWord(count)} ${isOne ? "institution" : "institutions"}`, <>{isOne ? "is" : "are"} <Accent>waiting.</Accent></>]
          : ["The platform,", <Accent key="accent">today.</Accent>]}
      />
      {error && !overview ? (
        <ErrorState onRetry={retry} title="The overview could not be loaded">{error}</ErrorState>
      ) : (
        <>
          {(!overview || count > 0) && (
            <section aria-label="Institutions awaiting verification">
              <ol className="border-b border-line">
                {waitingFailed ? (
                  <AttentionRow action={<Button onClick={retry}>Try again</Button>} tag="Not loaded" title="The waiting institutions could not be listed." tone="neutral">They are on the Institutions page too.</AttentionRow>
                ) : waiting ? waiting.map((institution, index) => (
                  <AttentionRow
                    action={<ButtonLink className="rounded-none!" href={AWAITING_PATH} size="lg" variant="primary"><span>Review<span className="sr-only"> {institution.name}</span></span><ArrowRight aria-hidden="true" className="size-4" strokeWidth={2.5} /></ButtonLink>}
                    key={institution.id}
                    row={index}
                    tag={<StatusPill label="Awaiting" set="institution" value="awaiting" />}
                    title={institution.name}
                  >
                    <span className="font-mono text-code text-neutral-600">{institution.registrationNumber} · registered {formatDay(institution.createdAt)}</span>
                  </AttentionRow>
                )) : [0, 1].map((row) => <AttentionRowSkeleton key={row} />)}
              </ol>
              <p className="mt-3 text-[15px]/[23px] text-neutral-700">
                {waiting && count > waiting.length && <><Link className="text-link rounded-sm font-semibold" href={AWAITING_PATH}>And {formatNumber(count - waiting.length)} more</Link>. </>}
                They can sign in and set up, but cannot be approved to issue until you verify them.
              </p>
              {!overview && <p className="sr-only" role="status">Loading the overview</p>}
            </section>
          )}

          {events.length > 0 && (
            <Link className="group grid items-center gap-x-[18px] gap-y-2 border-l-8 border-danger-700 bg-white px-5 py-[18px] sm:grid-cols-[auto_minmax(0,1fr)_auto]" data-security-events="" href="/admin/audit-log">
              <ShieldAlert aria-hidden="true" className="size-7 text-danger-700" />
              <span>
                <span className="block text-h3">{formatCount(events.length, "security event")} in the last 7 days</span>
                <span className="text-[15px]/[22px] text-neutral-700">Status mismatch on a certificate{events[0].institution?.name ? ` from ${events[0].institution.name}` : ""}, {formatMoment(events[0].createdAt)}.</span>
              </span>
              <span className="text-link text-[15px]/[22px] font-semibold">Open the audit log</span>
            </Link>
          )}

          <Figures aria-label="Totals" role="group">
            <Figure hint={overview ? `${formatNumber(overview.institutions.verified)} verified · ${formatNumber(count)} awaiting` : undefined} label="Institutions" loading={!overview} value={overview?.institutions.total ?? 0} />
            <Figure hint={overview ? `${formatNumber(overview.certificates.active)} active · ${formatNumber(overview.certificates.revoked)} revoked` : undefined} label="Certificates issued" loading={!overview} value={overview?.certificates.total ?? 0} />
            <Figure hint="with an account" label="Students" loading={!overview} value={overview?.students.total ?? 0} />
            <Figure hint="since the start" label="Verifications" loading={!overview} value={overview?.verifications.total ?? 0} />
          </Figures>
          <p className="text-body-sm text-neutral-600">Counts only. No student or employer is named here.</p>
        </>
      )}
    </div>
  );
}
