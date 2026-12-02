"use client";

import { Image as ImageIcon, RotateCw, ScanLine } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { QrPhotoButton } from "@/components/QrPhotoButton";
import { QrScanButton } from "@/components/public/QrScanButton";
import { Alert } from "@/components/ui/Alert";
import { Button, buttonStyles } from "@/components/ui/Button";
import { Card, PageHeader } from "@/components/ui/Card";
import { Field, Input } from "@/components/ui/Field";
import { VerificationChecking } from "@/components/VerificationChecking";
import { VerificationRequestError, VerificationResult } from "@/components/VerificationResult";
import { ApiError, verifyCertificate, type CertificateVerificationResult } from "@/lib/api";
import { certificateIdInput } from "@/lib/useCertificateIdForm";
import { normaliseCertificateUid, validateCertificateUid } from "@/lib/verification";

type Method = "qr" | "manual_id";

/** Checks one certificate in place: every check is recorded for this employer. */
export function EmployerVerifyPanel({ initialUid = "" }: { initialUid?: string }) {
  const [certificateUid, setCertificateUid] = useState(initialUid);
  const [outcome, setOutcome] = useState<{ result: CertificateVerificationResult; uid: string; method: Method; checkedAt: number } | null>(null);
  const [validationError, setValidationError] = useState("");
  const [photoProblem, setPhotoProblem] = useState("");
  const [requestError, setRequestError] = useState<{ message: string; rateLimited: boolean; retryAfterSeconds: number | null; uid: string; method: Method } | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);

  function clearOutcome() {
    setOutcome(null);
    setValidationError("");
    setPhotoProblem("");
    setRequestError(null);
  }

  function handleChange(value: string) {
    setCertificateUid(value);
    // Never leave a verdict on screen next to a UID it wasn't produced for.
    clearOutcome();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const uid = normaliseCertificateUid(certificateUid);
    clearOutcome();

    const invalidReason = validateCertificateUid(uid);
    if (invalidReason) {
      setValidationError(invalidReason);
      document.getElementById("certificate-uid")?.focus();
      return;
    }
    await runVerification(uid, "manual_id");
  }

  /** A scanned code is verified in place, recorded as a QR scan. */
  function handleScan(scannedUid: string) {
    const uid = normaliseCertificateUid(scannedUid);
    setCertificateUid(uid);
    clearOutcome();
    void runVerification(uid, "qr");
  }

  async function runVerification(uid: string, method: Method) {
    setIsVerifying(true);
    try {
      const result = await verifyCertificate(uid, method);
      setOutcome({ result, uid, method, checkedAt: Date.now() });
    } catch (verificationError) {
      setRequestError({
        message: verificationError instanceof Error ? verificationError.message : "Verification could not be completed.",
        // Too many requests: the message says when to try again. Nothing is retried automatically.
        rateLimited: verificationError instanceof ApiError && verificationError.isRateLimited,
        retryAfterSeconds: verificationError instanceof ApiError ? verificationError.retryAfterSeconds : null,
        uid,
        method,
      });
    } finally {
      setIsVerifying(false);
    }
  }

  function checkAgain(uid: string, method: Method) {
    clearOutcome();
    void runVerification(uid, method);
  }

  const scanIcon = <ScanLine aria-hidden="true" className="size-[18px]" />;
  return (
    <div className="flex flex-col gap-6">
      <PageHeader description={<>Check one certificate by its ID or QR code. For many at once, use <Link className="text-link rounded-sm" href="/employer/bulk">Bulk verify</Link>.</>} title="Verify a certificate" />

      <Card as="div" className="p-4 md:p-5">
        <form className="flex flex-col gap-4" noValidate onSubmit={handleSubmit}>
          {/* On phones the camera is the quickest way, so it comes first. */}
          <QrScanButton className={`${buttonStyles({ size: "lg", variant: "primary" })} md:hidden`} disabled={isVerifying} onScan={handleScan}>{scanIcon}Scan the QR code</QrScanButton>
          <Field error={validationError} id="certificate-uid" label="Certificate ID">
            {(control) => (
              <div className="flex flex-wrap gap-2.5">
                <Input {...control} {...certificateIdInput} className="min-h-12 flex-1 basis-80 text-body! max-md:basis-40" mono onChange={(event) => handleChange(event.target.value)} placeholder="3f2b8c1e-5a6d-4e7f-9a0b-1c2d3e4f5a6b" value={certificateUid} />
                <Button className="max-md:border-neutral-200! max-md:bg-white! max-md:text-neutral-900!" loading={isVerifying} loadingText="Verifying…" size="lg" type="submit" variant="primary">Verify</Button>
                <span aria-hidden="true" className="mx-1 w-px bg-neutral-100 max-xl:hidden" />
                <QrScanButton className={`${buttonStyles({ size: "lg" })} max-md:hidden`} disabled={isVerifying} onScan={handleScan}>{scanIcon}Scan the QR code</QrScanButton>
                <QrPhotoButton className={`${buttonStyles({ size: "lg" })} max-md:hidden`} disabled={isVerifying} onProblem={setPhotoProblem} onScan={handleScan}><ImageIcon aria-hidden="true" className="size-[18px]" />Upload a photo</QrPhotoButton>
              </div>
            )}
          </Field>
          {photoProblem && <Alert live="alert" tone="warning">{photoProblem}</Alert>}
        </form>
      </Card>

      {isVerifying && <VerificationChecking />}
      {requestError && (
        <VerificationRequestError
          checkedUid={requestError.uid}
          message={requestError.message}
          onRetry={() => checkAgain(requestError.uid, requestError.method)}
          rateLimited={requestError.rateLimited}
          retryAfterSeconds={requestError.retryAfterSeconds}
        />
      )}
      {outcome && (
        <div className="relative flex flex-col gap-4">
          <VerificationResult
            actions={outcome.result.result === "pending-chain" && <Button className="self-start max-md:w-full" icon={<RotateCw aria-hidden="true" className="size-[18px]" />} onClick={() => checkAgain(outcome.uid, outcome.method)} size="lg">Check again</Button>}
            checkedAt={outcome.checkedAt}
            checkedUid={outcome.uid}
            result={outcome.result}
          />
          <Link className="text-link self-start rounded-sm text-body-sm font-semibold md:absolute md:top-0 md:right-0" href="/employer/history">Saved to your history</Link>
        </div>
      )}
    </div>
  );
}
