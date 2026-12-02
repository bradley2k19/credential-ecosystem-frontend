"use client";

import { ArrowRight, Check, ChevronLeft, Download, FileCheck, Link2, Share2 } from "lucide-react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import QRCode from "qrcode";
import { useEffect, useRef, useState } from "react";
import { CertificateExportFeedback, useCertificateExport } from "@/components/certificate/CertificateExport";
import type { CertificateDrawing } from "@/components/certificate/VerifiedCertificate";
import { CertificateCorrectionSection } from "@/components/corrections/CertificateCorrectionSection";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { publicRecordNote, publicRecordState, StudentCertificatePills } from "@/components/StudentCertificateBadges";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader, KeyValueList, PageHeader } from "@/components/ui/Card";
import { ShortId } from "@/components/ui/CopyButton";
import { Input } from "@/components/ui/Field";
import { ErrorState, Skeleton } from "@/components/ui/states";
import { getStudentCertificate, getStudentCorrectionRequests, type CorrectionRequest, type StudentCertificateDetail as StudentCertificateRecord } from "@/lib/api";
import { getQrVerificationLink, getVerificationLink } from "@/lib/appUrl";
import { renderDataFromCertificate } from "@/lib/certificateDesign";
import { certificatePdfFileName } from "@/lib/certificatePdf";
import { formatDate } from "@/lib/format";

const QR_SIZE = 256;
const drawingPlaceholder = <Skeleton className="aspect-[1.414] w-full rounded-xl" />;

// The renderer and its fonts come after the page, so the details and the actions are there first.
const CertificateFigure = dynamic(() => import("@/components/certificate/VerifiedCertificate").then((module) => module.VerifiedCertificate), { ssr: false, loading: () => drawingPlaceholder });

interface LoadedCertificate {
  record: StudentCertificateRecord;
  /** Kept as loaded: the drawing starts again when this object changes. */
  render: CertificateDrawing;
  qrDataUrl: string;
}

export function StudentCertificateDetail({ certificateId }: { certificateId: string }) {
  const [loaded, setLoaded] = useState<LoadedCertificate | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [correction, setCorrection] = useState<{ latest: CorrectionRequest | null; error: string } | null>(null);

  useEffect(() => {
    let active = true;
    void getStudentCertificate(certificateId)
      .then(async (record) => {
        // Generated at 2x the display size so it stays sharp on screen.
        const qrDataUrl = await QRCode.toDataURL(getQrVerificationLink(record.certificateUid), { width: QR_SIZE * 2, margin: 2, errorCorrectionLevel: "M" });
        if (active) setLoaded({ record, render: { snapshot: record.renderSnapshot, data: renderDataFromCertificate(record) }, qrDataUrl });
      })
      .catch((requestError: unknown) => {
        if (active) setError(requestError instanceof Error ? requestError.message : "This certificate could not be loaded.");
      });
    void getStudentCorrectionRequests()
      // Newest first: the first one for this certificate is the latest.
      .then((response) => { if (active) setCorrection({ latest: response.correctionRequests.find((request) => request.certificate.id === certificateId) ?? null, error: "" }); })
      .catch((requestError: unknown) => { if (active) setCorrection({ latest: null, error: requestError instanceof Error ? requestError.message : "Your correction requests could not be loaded." }); });
    return () => { active = false; };
  }, [attempt, certificateId]);

  return (
    <div className="flex flex-col gap-5">
      <Link className="-ml-1 inline-flex min-h-8 items-center gap-1 self-start rounded-sm pr-2 text-body-sm font-semibold text-brand-700 hover:text-brand-800 hover:underline max-md:min-h-11" href="/student/dashboard"><ChevronLeft aria-hidden="true" className="size-[18px]" />My certificates</Link>
      {error ? (
        <ErrorState onRetry={() => { setError(""); setAttempt((current) => current + 1); }} title="This certificate could not be loaded">{error}</ErrorState>
      ) : loaded ? (
        <CertificateView {...loaded} correction={correction} onCorrection={(latest) => setCorrection({ latest, error: "" })} />
      ) : (
        <div aria-busy="true" className="@container flex flex-col gap-5">
          <p className="sr-only" role="status">Loading the certificate</p>
          <div className="flex flex-col gap-3"><Skeleton className="h-8 w-72 max-w-full" /><Skeleton className="h-5 w-56 max-w-full" /></div>
          <div className="grid gap-6 @4xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">{drawingPlaceholder}<div className="flex flex-col gap-4"><Skeleton className="h-48 w-full rounded-lg" /><Skeleton className="h-56 w-full rounded-lg" /></div></div>
        </div>
      )}
    </div>
  );
}

function CertificateView({ record, render, qrDataUrl, correction, onCorrection }: LoadedCertificate & {
  correction: { latest: CorrectionRequest | null; error: string } | null;
  onCorrection: (request: CorrectionRequest) => void;
}) {
  const [copied, setCopied] = useState(false);
  const copiedTimer = useRef<number | undefined>(undefined);
  const [actionError, setActionError] = useState("");
  const { isExporting, result: exportResult, failure: exportFailure, runExport } = useCertificateExport();
  useEffect(() => () => window.clearTimeout(copiedTimer.current), []);

  const isRevoked = record.status === "REVOKED";
  const replacement = correction?.latest?.replacement;
  const verificationLink = getVerificationLink(record.certificateUid);
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";
  const note = publicRecordNote(record);

  async function handleCopy() {
    setActionError("");
    window.clearTimeout(copiedTimer.current);
    try {
      await navigator.clipboard.writeText(verificationLink);
      setCopied(true);
      copiedTimer.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setActionError("The link could not be copied automatically. Select it under “Share it” and copy it yourself.");
    }
  }

  async function handleShare() {
    setActionError("");
    try {
      await navigator.share({
        title: `${record.certificateType} — ${record.programName}`,
        text: "Verify the authenticity of this certificate:",
        url: verificationLink,
      });
    } catch (shareError) {
      // Closing the share sheet is not an error.
      if (!(shareError instanceof DOMException && shareError.name === "AbortError")) setActionError("Sharing is not available right now. Copy the link instead.");
    }
  }

  function handleDownload() {
    if (isRevoked) return;
    setActionError("");
    void runExport({
      snapshot: record.renderSnapshot,
      data: renderDataFromCertificate(record),
      fileName: certificatePdfFileName(record.programName, record.certificateUid),
    });
  }

  return (
    <>
      <PageHeader
        actions={(
          <>
            <Button icon={copied ? <Check aria-hidden="true" className="size-[18px] text-success-700" strokeWidth={2.5} /> : <Link2 aria-hidden="true" className="size-[18px]" />} onClick={() => void handleCopy()}>
              <span aria-live="polite">{copied ? "Link copied" : <>Copy <span className="max-md:hidden">verification </span>link</>}</span>
            </Button>
            {canShare && <Button icon={<Share2 aria-hidden="true" className="size-[18px]" />} onClick={() => void handleShare()}>Share</Button>}
            {/* On phones it comes first, over the whole width. */}
            <Button aria-describedby={isRevoked ? "revoked-note" : undefined} className="max-md:-order-1 max-md:basis-full!" disabled={isRevoked} icon={<Download aria-hidden="true" className="size-[18px]" />} loading={isExporting} loadingText="Preparing the PDF…" onClick={handleDownload} variant="primary">Download PDF</Button>
          </>
        )}
        description={(
          <span className="mt-2 flex flex-wrap items-center gap-2 text-body-sm">
            <StudentCertificatePills certificate={record} replaced={Boolean(replacement)} />
            <span>{record.institutionName} · issued {formatDate(record.issueDate)}</span>
          </span>
        )}
        title={record.certificateType}
      />

      {actionError && <Alert tone="danger">{actionError}</Alert>}
      <CertificateExportFeedback failure={exportFailure} result={exportResult} />
      {isRevoked && (
        <Alert live="off" tone="danger">
          <div className="flex flex-col gap-1" id="revoked-note">
            <p className="font-semibold">This certificate was revoked by {record.institutionName}.</p>
            <p>Reason: {record.revokedReason || "none was given."}</p>
            <p>{publicRecordState(record) === "confirmed" && "Anyone who checks it sees that it is revoked. "}It cannot be downloaded, so that an invalid copy cannot circulate.</p>
          </div>
        </Alert>
      )}
      {isRevoked && replacement && (
        <Link className="flex items-center gap-3 rounded-lg border border-brand-200 bg-brand-50 px-4 py-3.5 text-body-sm text-brand-900 hover:border-brand-300" href={`/student/certificates/${replacement.id}`}>
          <FileCheck aria-hidden="true" className="size-[22px] shrink-0 text-brand-700" />
          <span className="min-w-0 flex-1"><span className="block font-semibold">A corrected certificate replaces this one</span><span className="wrap-anywhere">{replacement.certificateType}</span></span>
          <ArrowRight aria-hidden="true" className="size-[18px] shrink-0" />
        </Link>
      )}
      {note && <Alert tone="warning"><strong className="font-semibold">{publicRecordState(record) === "pending" ? "Being recorded." : "Not on public record yet."}</strong> {note} You can still view and share this certificate.</Alert>}

      <div className="@container">
        <div className="grid items-start gap-6 @4xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
          <section aria-label="Certificate" className="min-w-0">
            <ErrorBoundary
              fallback={() => <Alert live="off" tone="warning">The certificate cannot be drawn on this device. Its details are complete, and its link works.</Alert>}
              name="student certificate"
              resetKeys={[render]}
            >
              <CertificateFigure caption="Your certificate, as issued" render={render} revoked={isRevoked} />
            </ErrorBoundary>
            {record.snapshotIsFallback && <p className="mt-3 text-center text-code text-neutral-600">This certificate was issued before custom templates.</p>}
          </section>

          <div className="flex min-w-0 flex-col gap-4">
            <Card>
              <CardHeader title="Share it" />
              <div className="flex flex-col gap-4 px-6 pb-5 max-md:px-4">
                <div className="flex items-center gap-4">
                  <Image alt={`QR code linking to the verification page for certificate ${record.certificateUid}`} className="size-[132px] shrink-0 rounded-md border border-neutral-100" height={QR_SIZE} src={qrDataUrl} unoptimized width={QR_SIZE} />
                  <div className="flex min-w-0 flex-col items-start gap-1.5 text-code text-neutral-600">
                    <span>Certificate ID</span>
                    <ShortId value={record.certificateUid} what="certificate ID" />
                    <span>Anyone can scan the code or enter the ID to check it. They do not need an account.</span>
                  </div>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-code text-neutral-600" htmlFor="verification-link">Verification link</label>
                  <Input className="text-code!" id="verification-link" mono onFocus={(event) => event.target.select()} readOnly value={verificationLink} />
                </div>
              </div>
            </Card>
            <Card>
              <h2 className="sr-only">Details</h2>
              <KeyValueList
                className="px-6 py-5 max-md:px-4"
                items={[
                  { label: "Student", value: record.student.fullName },
                  { label: "Student number", value: record.student.studentNumber, mono: true },
                  { label: "Programme", value: record.programName },
                  { label: "Classification", value: record.classification || "Not specified" },
                  { label: "Issued", value: formatDate(record.issueDate) },
                  { label: "Graduated", value: record.graduationDate ? formatDate(record.graduationDate) : "Not specified" },
                ]}
              />
            </Card>
            {correction && <CertificateCorrectionSection certificate={record} latest={correction.latest} loadError={correction.error} onCreated={onCorrection} />}
          </div>
        </div>
      </div>
    </>
  );
}
