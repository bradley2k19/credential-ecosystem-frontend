"use client";

import { clsx } from "clsx";
import { Check, Plus, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { CorrectionRequestDialog } from "@/components/corrections/CorrectionRequestDialog";
import { CorrectionStageBadge } from "@/components/corrections/CorrectionStageBadge";
import { Alert } from "@/components/ui/Alert";
import { Block } from "@/components/ui/Block";
import { Button } from "@/components/ui/Button";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Accent, PageHeader } from "@/components/ui/PageHeader";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states";
import { getStudentCertificates, getStudentCorrectionRequests, type CorrectionRequest, type StudentCertificate } from "@/lib/api";
import { formatDayShort } from "@/lib/format";

/**
 * The student's correction requests, newest first, and the chosen one in full: what they wrote, the institution's note,
 * how far it is, and any replacement. The list and the details are one set of elements: beside each other on wide screens,
 * and on phones the details open under their request.
 */
export function StudentCorrections({ highlightId }: { highlightId?: string }) {
  const [requests, setRequests] = useState<CorrectionRequest[] | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [selectedId, setSelectedId] = useState(highlightId ?? "");
  // Asking for a correction from here: the certificates one can be asked for, once they are read.
  const [choice, setChoice] = useState<StudentCertificate[] | null>(null);
  const [isOpening, setIsOpening] = useState(false);
  const [openError, setOpenError] = useState("");

  useEffect(() => {
    let active = true;
    void getStudentCorrectionRequests()
      .then((response) => { if (active) setRequests(response.correctionRequests); })
      .catch((loadError: unknown) => { if (active) setError(loadError instanceof Error ? loadError.message : "Your correction requests could not be loaded."); });
    return () => { active = false; };
  }, [attempt]);

  const isLoading = !requests;
  useEffect(() => {
    if (highlightId && !isLoading) document.getElementById(`correction-${highlightId}`)?.scrollIntoView({ block: "center" });
  }, [highlightId, isLoading]);

  async function openRequest() {
    setIsOpening(true);
    setOpenError("");
    try {
      const { certificates } = await getStudentCertificates();
      // Newest first: the first request for a certificate is its latest. Only a rejected one can be asked again.
      const correctable = certificates.filter((certificate) => {
        const latest = requests?.find((request) => request.certificate.id === certificate.id);
        return certificate.status === "ACTIVE" && (!latest || latest.stage === "rejected");
      });
      if (correctable.length > 0) setChoice(correctable);
      else setOpenError("There is no certificate to correct: you need an active one that has no open request.");
    } catch (loadError) {
      setOpenError(loadError instanceof Error ? loadError.message : "Your certificates could not be loaded.");
    } finally {
      setIsOpening(false);
    }
  }

  const selected = requests?.some((request) => request.id === selectedId) ? selectedId : requests?.[0]?.id;
  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        actions={<Button className="rounded-none!" icon={<Plus aria-hidden="true" className="size-[18px]" />} loading={isOpening} loadingText="Opening…" onClick={() => void openRequest()} size="lg" variant="primary">Request a correction</Button>}
        description="Ask your institution to fix a mistake on one of your certificates. An issued certificate never changes: it is replaced by a corrected one."
        lines={["Found a mistake?", <>Get it <Accent>corrected.</Accent></>]}
      />
      {openError && <Alert tone="danger">{openError}</Alert>}
      {error ? (
        <ErrorState onRetry={() => { setError(""); setAttempt((current) => current + 1); }} title="Your requests could not be loaded">{error}</ErrorState>
      ) : !requests ? (
        <Block aria-busy="true" className="border-b border-b-line lg:w-[38%]">
          <p className="sr-only" role="status">Loading your correction requests</p>
          {[0, 1, 2].map((index) => <div className="flex flex-col gap-3 border-b border-line py-5" key={index}><Skeleton className="h-4 w-3/5" /><Skeleton className="h-3 w-2/5" /></div>)}
        </Block>
      ) : requests.length === 0 ? (
        <Block data-corrections-empty="">
          <EmptyState action={<ButtonLink href="/student/dashboard">Go to my certificates</ButtonLink>} drawing="inbox" title="No correction requests">If something is wrong on a certificate, ask your institution to correct it.</EmptyState>
        </Block>
      ) : (
        <ul
          className="flex flex-col border-t-2 border-charcoal lg:grid lg:grid-cols-[minmax(0,38fr)_minmax(0,62fr)] lg:gap-x-11"
          data-corrections-list=""
          // The details span every row; the last row takes the height they need beyond the list.
          style={{ gridTemplateRows: `repeat(${requests.length}, auto) 1fr` }}
        >
          {requests.map((request, index) => {
            const isSelected = request.id === selected;
            return (
              <li
                className="border-b border-line lg:contents"
                data-correction-request={request.id}
                key={request.id}
              >
                <button
                  aria-controls={`correction-details-${request.id}`}
                  aria-expanded={isSelected}
                  className={clsx("row-in flex w-full flex-wrap items-start justify-between gap-x-3 gap-y-2 py-4 text-left transition-[padding] duration-(--duration-fast) lg:col-start-1 lg:self-start lg:border-b lg:border-line lg:pr-3", isSelected ? "lg:bg-white lg:pl-4 lg:shadow-[inset_4px_0_0_var(--charcoal)]" : "hover:bg-paper-2/60")}
                  id={`correction-${request.id}`}
                  onClick={() => setSelectedId(request.id)}
                  style={{ "--row": index } as CSSProperties}
                  type="button"
                >
                  <span className="min-w-0">
                    <span className="block text-[18px]/6 font-semibold wrap-anywhere">{request.certificate.certificateType}</span>
                    <span className="mt-0.5 block text-[15px]/[22px] wrap-anywhere text-neutral-600">{request.certificate.programName} · sent {formatDayShort(request.requestedAt)}</span>
                  </span>
                  <CorrectionStageBadge audience="student" stage={request.stage} />
                </button>
                <div
                  className={clsx("flex-col gap-7 pb-6 lg:col-start-2 lg:pt-5 lg:pb-0", isSelected ? "flex" : "hidden")}
                  id={`correction-details-${request.id}`}
                  style={{ gridRow: `1 / ${requests.length + 2}` }}
                >
                  <RequestDetails request={request} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {choice && (
        <CorrectionRequestDialog
          certificates={choice}
          onClose={() => setChoice(null)}
          onCreated={(request) => {
            setRequests((current) => [request, ...(current ?? [])]);
            setSelectedId(request.id);
            setChoice(null);
          }}
        />
      )}
    </div>
  );
}

function RequestDetails({ request }: { request: CorrectionRequest }) {
  return (
    <>
      <h2 className="display-heavy text-[30px]/[1.08] wrap-anywhere max-lg:sr-only">{request.certificate.certificateType}</h2>
      <div className="grid gap-x-8 gap-y-5 xl:grid-cols-2">
        <Words title="You wrote">{request.requestDetails}</Words>
        {request.resolutionNote && <Words title="Note from the institution">{request.resolutionNote}</Words>}
      </div>
      <div>
        <h3 className="mono-label mb-3.5 border-t border-line pt-4 text-brass-dark">Progress</h3>
        <ol className="flex flex-col">{progressOf(request).map((step, index, all) => <ProgressStep {...step} isLast={index === all.length - 1} key={step.title} />)}</ol>
      </div>
      <div className="flex flex-wrap gap-x-5 gap-y-2 text-body-sm">
        {request.replacement && <Link className="text-link rounded-sm font-semibold" href={`/student/certificates/${request.replacement.id}`}>Corrected certificate</Link>}
        <Link className="text-link rounded-sm font-semibold" href={`/student/certificates/${request.certificate.id}`}>{request.replacement ? "Original certificate" : "View the certificate"}</Link>
      </div>
    </>
  );
}

function Words({ title, children }: { title: string; children: string }) {
  return (
    <div className="min-w-0">
      <h3 className="mono-label mb-2 text-brass-dark">{title}</h3>
      <p className="border-l-[3px] border-brass pl-3.5 text-body wrap-anywhere whitespace-pre-line">{children}</p>
    </div>
  );
}

interface ProgressItem {
  title: string;
  detail: ReactNode;
  state: "done" | "current" | "todo" | "stopped";
}

/** The four steps of a correction, or the two of a rejected one. Only the first two have a date in the system. */
function progressOf(request: CorrectionRequest): ProgressItem[] {
  const decided = request.resolvedAt ? formatDayShort(request.resolvedAt) : "";
  const sent: ProgressItem = { title: "Sent", detail: formatDayShort(request.requestedAt), state: "done" };
  if (request.stage === "rejected") return [sent, { title: "Rejected", detail: decided, state: "stopped" }];
  const reached = { pending: 1, approved_awaiting_reissue: 2, replacement_issued: 3, completed: 4 }[request.stage];
  const state = (position: number) => position < reached ? "done" : position === reached ? "current" : "todo";
  return [
    sent,
    { title: "Approved", detail: reached > 1 ? decided : "Waiting for your institution", state: state(1) },
    { title: "Corrected certificate issued", detail: reached === 2 ? "Waiting for your institution. You will get a notification." : "", state: state(2) },
    { title: "Completed", detail: reached === 4 ? "The original is revoked" : "The original is revoked, so that only the right one is valid", state: state(3) },
  ];
}

const spoken = { done: "done", current: "waiting", todo: "not yet", stopped: "ended here" };

function ProgressStep({ title, detail, state, isLast }: ProgressItem & { isLast: boolean }) {
  return (
    <li aria-current={state === "current" ? "step" : undefined} className="flex gap-3.5">
      <span aria-hidden="true" className="flex flex-col items-center">
        <span className={clsx("flex size-7 shrink-0 items-center justify-center rounded-full", { done: "bg-brand-700 text-white", current: "border-[3px] border-brand-700", todo: "border-2 border-neutral-200", stopped: "bg-danger-700 text-white" }[state])}>
          {state === "done" && <Check className="size-4" strokeWidth={2.5} />}
          {state === "stopped" && <X className="size-4" strokeWidth={2.5} />}
          {state === "current" && <span className="size-2.5 rounded-full bg-brand-700" />}
        </span>
        {!isLast && <span className={clsx("min-h-4 w-0.5 flex-1", state === "done" ? "bg-brand-200" : "bg-neutral-100")} />}
      </span>
      <span className={clsx("min-w-0", !isLast && "pb-4")}>
        <span className={clsx("block text-body/7 font-semibold", state === "todo" && "text-neutral-600")}>{title}<span className="sr-only">, {spoken[state]}</span></span>
        {detail && <span className="block text-code text-neutral-600">{detail}</span>}
      </span>
    </li>
  );
}
