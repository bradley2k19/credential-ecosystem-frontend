"use client";

import { clsx } from "clsx";
import { Check, X } from "lucide-react";
import dynamic from "next/dynamic";
import { useEffect, useId, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { CorrectionStageBadge } from "@/components/corrections/CorrectionStageBadge";
import { Alert } from "@/components/ui/Alert";
import { Block } from "@/components/ui/Block";
import { Button } from "@/components/ui/Button";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { ShortId } from "@/components/ui/CopyButton";
import { Field } from "@/components/ui/Field";
import { FilterChips } from "@/components/ui/FilterChips";
import { IconButton } from "@/components/ui/IconButton";
import { Accent, PageHeader } from "@/components/ui/PageHeader";
import { Pagination } from "@/components/ui/Pagination";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states";
import { Textarea } from "@/components/ui/Textarea";
import {
  approveCorrectionRequest,
  getInstitutionCertificate,
  getInstitutionCorrectionRequest,
  getInstitutionCorrectionRequests,
  rejectCorrectionRequest,
  type CorrectionStage,
  type InstitutionCertificateDetail,
  type InstitutionCorrectionRequest,
} from "@/lib/api";
import { renderDataFromCertificate } from "@/lib/certificateDesign";
import { formatDateShort, formatDayShort, formatMomentShort, numberWord } from "@/lib/format";
import { pendingCorrections } from "@/lib/liveCounts";

const ScaledCertificate = dynamic(() => import("@/components/certificate/ScaledCertificate").then((module) => module.ScaledCertificate), {
  ssr: false,
  loading: () => <Skeleton className="aspect-[1.414] w-full rounded-none" />,
});

type StatusFilter = "" | "pending" | "approved" | "rejected";
const PAGE_SIZE = 20;

/** The institution's correction requests by status, and beside them the chosen one in full, with the decision. */
export function InstitutionCorrections({ initialRequestId }: { initialRequestId?: string }) {
  const [status, setStatus] = useState<StatusFilter>("pending");
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<InstitutionCorrectionRequest[]>([]);
  const [total, setTotal] = useState(0);
  const [pendingCount, setPendingCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [openId, setOpenId] = useState(initialRequestId ?? "");

  useEffect(() => {
    let active = true;
    void getInstitutionCorrectionRequests({ status, page, limit: PAGE_SIZE })
      .then((response) => {
        if (!active) return;
        setRows(response.correctionRequests);
        setTotal(response.pagination.total);
        setPendingCount(response.pendingCount);
        pendingCorrections.set(response.pendingCount);
      })
      .catch((loadError: unknown) => { if (active) setError(loadError instanceof Error ? loadError.message : "Correction requests could not be loaded."); })
      .finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, [status, page, reloadKey]);

  function reload(changes: { status?: StatusFilter; page?: number } = {}) {
    setIsLoading(true);
    setError("");
    if (changes.status !== undefined) setStatus(changes.status);
    if (changes.page !== undefined) setPage(changes.page);
    setReloadKey((key) => key + 1);
  }

  const isOne = pendingCount <= 1;
  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        description="An issued certificate never changes. To correct one, approve the request, issue a corrected certificate, then revoke the original."
        lines={isLoading && rows.length === 0
          ? ["Requests from", <>your <Accent>students.</Accent></>]
          : [`${numberWord(pendingCount)} ${isOne ? "request" : "requests"}`, <>{isOne ? "is" : "are"} <Accent>waiting.</Accent></>]}
      />
      <div className={clsx("grid items-start gap-x-11 gap-y-9", openId && "lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]")}>
        <Block aria-label="Requests" className={clsx(openId && "max-lg:order-last")}>
          <FilterChips
            className="my-4"
            label="Status"
            onChange={(next) => reload({ status: next, page: 1 })}
            options={[{ value: "pending", label: "Pending", count: pendingCount }, { value: "approved", label: "Approved" }, { value: "rejected", label: "Rejected" }, { value: "", label: "All" }]}
            value={status}
          />
          {error ? (
            <ErrorState onRetry={() => reload()} title="The requests could not be loaded">{error}</ErrorState>
          ) : isLoading ? (
            <div className="border-b border-line">
              <p className="sr-only" role="status">Loading the requests</p>
              {[0, 1, 2].map((row) => <div className="flex flex-col gap-3 border-t border-line py-5" key={row}><Skeleton className="h-4 w-2/5" /><Skeleton className="h-3 w-3/5" /></div>)}
            </div>
          ) : rows.length === 0 ? (
            <div className="border-y border-line" data-corrections-empty="">
              <EmptyState drawing="inbox" title={status === "pending" ? "No requests are waiting for a decision" : "No requests with this status"}>When a student asks for a correction it appears here, and you get a notification.</EmptyState>
            </div>
          ) : (
            <>
              <ul className="border-b border-line" data-corrections-table="">
                {rows.map((row, index) => (
                  <li
                    className={clsx("row-in grid items-start gap-x-5 gap-y-2 border-t border-line py-4 sm:grid-cols-[minmax(0,1fr)_auto]", row.id === openId && "bg-white pr-4 pl-4 shadow-[inset_4px_0_0_var(--charcoal)]")}
                    data-correction-row={row.id}
                    key={row.id}
                    style={{ "--row": Math.min(index, 8) } as CSSProperties}
                  >
                    <div className="min-w-0">
                      <p className="text-[18px]/6 font-semibold wrap-anywhere">{row.student.fullName}</p>
                      <p className="mt-0.5 text-[15px]/[22px] wrap-anywhere text-neutral-700">{row.certificate.certificateType} · {row.certificate.programName}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                        <CorrectionStageBadge audience="institution" stage={row.stage} />
                        <span className="font-mono text-code text-neutral-600">{formatDayShort(row.requestedAt)}</span>
                      </div>
                    </div>
                    <Button aria-current={row.id === openId || undefined} onClick={() => setOpenId(row.id)} size="sm"><span>Open<span className="sr-only"> the request of {row.student.fullName}</span></span></Button>
                  </li>
                ))}
              </ul>
              <Pagination onPageChange={(next) => reload({ page: next })} page={page} pageSize={PAGE_SIZE} total={total} />
            </>
          )}
        </Block>
        {openId && <CorrectionDetail key={openId} onChanged={() => reload()} onClose={() => setOpenId("")} requestId={openId} />}
      </div>
    </div>
  );
}

const stages: { title: string; reached: CorrectionStage[] }[] = [
  { title: "Review", reached: ["approved_awaiting_reissue", "replacement_issued", "completed"] },
  { title: "Reissue corrected", reached: ["replacement_issued", "completed"] },
  { title: "Revoke the original", reached: ["completed"] },
  { title: "Completed", reached: ["completed"] },
];

/** The four steps of a correction. A rejected one ended at the first, which its pill says. */
function Stages({ stage }: { stage: CorrectionStage }) {
  if (stage === "rejected") return null;
  const current = stages.findIndex((step) => !step.reached.includes(stage));
  return (
    <ol aria-label="Stages" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {stages.map((step, index) => {
        const done = step.reached.includes(stage);
        return (
          <li aria-current={index === current ? "step" : undefined} className={clsx("flex items-baseline gap-1.5 border-t-[3px] pt-2 text-body-sm", done ? "border-success-700" : index === current ? "border-charcoal font-semibold" : "border-line text-neutral-600")} key={step.title}>
            {done ? <Check aria-hidden="true" className="size-3.5 shrink-0 self-center text-success-700" strokeWidth={3} /> : <span aria-hidden="true" className="font-mono text-caption">{index + 1}</span>}
            <span>{step.title}{done && <span className="sr-only">, done</span>}</span>
          </li>
        );
      })}
    </ol>
  );
}

type Decision = "approve" | "reject";

/** One request: its text, the student, the original certificate drawn as issued, and the next step. */
function CorrectionDetail({ requestId, onClose, onChanged }: { requestId: string; onClose: () => void; onChanged: () => void }) {
  const noteId = useId();
  const titleId = useId();
  const ref = useRef<HTMLElement>(null);
  const [request, setRequest] = useState<InstitutionCorrectionRequest | null>(null);
  const [original, setOriginal] = useState<InstitutionCertificateDetail | null>(null);
  const [loadError, setLoadError] = useState("");
  const [decision, setDecision] = useState<Decision | null>(null);
  const [note, setNote] = useState("");
  const [decisionError, setDecisionError] = useState("");
  const [isDeciding, setIsDeciding] = useState(false);

  useEffect(() => {
    let active = true;
    void getInstitutionCorrectionRequest(requestId)
      .then(async (loaded) => {
        if (!active) return;
        setRequest(loaded);
        const certificate = await getInstitutionCertificate(loaded.certificate.id);
        if (active) setOriginal(certificate);
      })
      .catch((error: unknown) => { if (active) setLoadError(error instanceof Error ? error.message : "This correction request could not be loaded."); });
    return () => { active = false; };
  }, [requestId]);

  // It opens beside the list, or above it on narrow screens: bring the person (and their screen reader) to it.
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
    ref.current?.scrollIntoView({ block: "nearest" });
  }, []);

  async function confirmDecision(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!request || !decision) return;
    if (decision === "reject" && !note.trim()) {
      setDecisionError("Add a note explaining why the request is rejected. The student will see it.");
      return;
    }
    setIsDeciding(true);
    setDecisionError("");
    try {
      const updated = decision === "approve" ? await approveCorrectionRequest(request.id, note.trim() || undefined) : await rejectCorrectionRequest(request.id, note.trim());
      setRequest(updated);
      setDecision(null);
      setNote("");
      onChanged();
      void pendingCorrections.refresh();
    } catch (error) {
      setDecisionError(error instanceof Error ? error.message : "The decision could not be saved.");
    } finally {
      setIsDeciding(false);
    }
  }

  return (
    <section aria-labelledby={titleId} className="min-w-0 scroll-mt-20 border-t-2 border-charcoal focus:outline-none" data-testid="correction-detail" ref={ref} tabIndex={-1}>
      <div className="flex items-start justify-between gap-4 pt-4">
        <div className="min-w-0">
          <p className="mono-label text-brass-dark">{request ? `${request.certificate.certificateType} · ${request.certificate.programName}` : "Correction request"}</p>
          <h2 className="mt-2 display-heavy text-[30px]/[1.08] wrap-anywhere" id={titleId}>{request?.student.fullName ?? (loadError ? "Not loaded" : "Loading…")}</h2>
        </div>
        <IconButton className="-mt-1.5 -mr-2" disabled={isDeciding} label="Close" onClick={onClose}><X aria-hidden="true" /></IconButton>
      </div>
      {loadError ? (
        <Alert className="mt-4" tone="danger">{loadError}</Alert>
      ) : !request ? (
        <div className="mt-5 flex flex-col gap-3" role="status"><span className="sr-only">Loading the request</span><Skeleton className="h-4 w-3/5" /><Skeleton className="h-24 w-full" /><Skeleton className="aspect-[1.414] w-full rounded-none" /></div>
      ) : (
        <div className="mt-4 flex flex-col gap-6">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-neutral-600">
            <CorrectionStageBadge audience="institution" stage={request.stage} />
            <span className="font-mono text-code">{request.student.studentNumber}</span>
            <ShortId value={request.certificate.certificateUid} what="certificate ID" />
          </div>
          <Stages stage={request.stage} />
          <div>
            <h3 className="mono-label mb-2 text-brass-dark">The student wrote · {formatMomentShort(request.requestedAt)}</h3>
            <p className="border-l-[3px] border-brass pl-3.5 text-[17px]/[26px] wrap-anywhere whitespace-pre-line" data-request-text="">{request.requestDetails}</p>
          </div>
          {request.resolutionNote && (
            <div>
              <h3 className="mono-label mb-2 text-brass-dark">Your note</h3>
              <p className="border-l-[3px] border-line pl-3.5 text-body wrap-anywhere whitespace-pre-line">{request.resolutionNote}</p>
            </div>
          )}

          {request.stage === "pending" && !decision && (
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap gap-2.5 max-md:*:flex-1">
                <Button className="rounded-none!" onClick={() => setDecision("approve")} size="lg" variant="primary">Approve</Button>
                <Button className="rounded-none!" onClick={() => setDecision("reject")} size="lg">Reject</Button>
              </div>
              <p className="text-body-sm text-neutral-600">After approving, you issue the corrected certificate from a form that is already filled in. Then we ask you to revoke the original.</p>
            </div>
          )}

          {request.stage === "pending" && decision && (
            <form className="flex flex-col gap-4 border-[1.5px] border-charcoal bg-white p-5" data-decision-form={decision} noValidate onSubmit={confirmDecision}>
              <div>
                <p className="text-h3">{decision === "approve" ? "Approve this request?" : "Reject this request?"}</p>
                <p className="mt-1 text-[15px]/[23px] text-neutral-700">
                  {decision === "approve"
                    ? "Approving changes nothing on the certificate. Next you issue a corrected certificate and then revoke the original."
                    : "The student is told the request was rejected, with your note. The certificate stays as it is."}
                </p>
              </div>
              <Field error={decisionError && <span role="alert">{decisionError}</span>} id={noteId} label={decision === "approve" ? "Note to the student (optional)" : "Note to the student (required)"}>
                {(control) => <Textarea {...control} maxLength={1000} onChange={(event) => { setNote(event.target.value); setDecisionError(""); }} value={note} />}
              </Field>
              <div className="flex flex-wrap gap-2.5 max-md:*:flex-1">
                <Button loading={isDeciding} loadingText="Saving…" type="submit" variant={decision === "approve" ? "primary" : "destructive"}>{decision === "approve" ? "Confirm approval" : "Confirm rejection"}</Button>
                <Button disabled={isDeciding} onClick={() => { setDecision(null); setDecisionError(""); }}>Back</Button>
              </div>
            </form>
          )}

          {request.stage === "approved_awaiting_reissue" && (
            <ButtonLink className="self-start rounded-none! max-md:w-full" data-reissue-link="" href={`/institution/certificates?correct=${encodeURIComponent(request.id)}`} size="lg" variant="primary">Reissue corrected certificate</ButtonLink>
          )}
          {request.stage === "replacement_issued" && (
            <Alert live="off" tone="warning">
              <p><strong className="font-semibold">Now revoke the original.</strong> The corrected certificate <span className="font-mono text-code break-all">{request.replacement?.certificateUid}</span> is issued.</p>
              <ButtonLink className="mt-3" href={`/institution/certificates?correct=${encodeURIComponent(request.id)}`} variant="destructive">Revoke the original certificate</ButtonLink>
            </Alert>
          )}
          {request.stage === "completed" && <Alert live="off" tone="success">Completed: the corrected certificate is issued and the original is revoked.</Alert>}

          <div className="bg-paper-2 p-4 md:p-5">
            <p className="mono-label mb-3 text-brass-dark">The original certificate, as issued{original ? ` · ${formatDateShort(original.issueDate)}` : ""}</p>
            {original ? (
              <div className="bg-white p-2 shadow-md"><ScaledCertificate data={renderDataFromCertificate(original)} snapshot={original.renderSnapshot} /></div>
            ) : (
              <div role="status"><span className="sr-only">Loading the certificate</span><Skeleton className="aspect-[1.414] w-full rounded-none" /></div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
