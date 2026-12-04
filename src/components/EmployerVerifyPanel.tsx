"use client";

import { Image as ImageIcon, RotateCw, ScanLine } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { QrPhotoButton } from "@/components/QrPhotoButton";
import { QrScanButton } from "@/components/public/QrScanButton";
import { Alert } from "@/components/ui/Alert";
import { Button, buttonStyles } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { Accent, PageHeader } from "@/components/ui/PageHeader";
import { VerificationChecking } from "@/components/VerificationChecking";
import { VerificationRequestError, VerificationResult } from "@/components/VerificationResult";
import { ApiError, verifyCertificate, type CertificateVerificationResult } from "@/lib/api";
import { certificateIdInput } from "@/lib/useCertificateIdForm";
import { normaliseCertificateUid, validateCertificateUid } from "@/lib/verification";

type Method = "qr" | "manual_id";

const inlineAction = "text-link inline-flex cursor-pointer items-center gap-2 rounded-sm font-semibold";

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
    <div className="flex flex-col gap-8">
      <PageHeader lines={["Check it", <>before you <Accent>trust it.</Accent></>]} />

      <div>
        <form className="flex max-w-[900px] flex-col gap-4" noValidate onSubmit={handleSubmit}>
          {/* On phones the camera is the quickest way, so it comes first. */}
          <QrScanButton className={`${buttonStyles({ size: "xl", variant: "primary" })} rounded-none! md:hidden`} disabled={isVerifying} onScan={handleScan}>{scanIcon}Scan the QR code</QrScanButton>
          <Field error={validationError} id="certificate-uid" label={<span className="mono-label text-brass-dark">Certificate ID</span>}>
            {(control) => (
              <div className="flex max-md:flex-col max-md:gap-3">
                <Input {...control} {...certificateIdInput} className="min-h-[60px]! flex-1 rounded-none! border-2! border-charcoal! px-[18px]! text-[17px]! lg:text-[20px]!" mono onChange={(event) => handleChange(event.target.value)} placeholder="3f2b8c1e-5a6d-4e7f-9a0b-1c2d3e4f5a6b" value={certificateUid} />
                <Button className="rounded-none! max-md:border-neutral-200! max-md:bg-white! max-md:text-neutral-900!" loading={isVerifying} loadingText="Verifying…" size="xl" type="submit" variant="primary">Verify</Button>
              </div>
            )}
          </Field>
          <div className="flex flex-wrap items-center gap-x-7 gap-y-2 text-[15px]/[22px]">
            <QrScanButton className={`${inlineAction} max-md:hidden`} disabled={isVerifying} onScan={handleScan}>{scanIcon}Scan the QR code</QrScanButton>
            <QrPhotoButton className={`${inlineAction} max-md:hidden`} disabled={isVerifying} onProblem={setPhotoProblem} onScan={handleScan}><ImageIcon aria-hidden="true" className="size-[18px]" />Upload a photo</QrPhotoButton>
            <span className="text-neutral-600">For many at once, use <Link className="text-link rounded-sm font-semibold" href="/employer/bulk">Bulk verify</Link>.</span>
          </div>
          {photoProblem && <Alert live="alert" tone="warning">{photoProblem}</Alert>}
        </form>
      </div>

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
        <div className="border-t-2 border-charcoal pt-6">
          <VerificationResult
            actions={outcome.result.result === "pending-chain" && <Button className="self-start max-md:w-full" icon={<RotateCw aria-hidden="true" className="size-[18px]" />} onClick={() => checkAgain(outcome.uid, outcome.method)} size="lg">Check again</Button>}
            checkedAt={outcome.checkedAt}
            checkedUid={outcome.uid}
            result={outcome.result}
            saved={<Link className="text-link rounded-sm" href="/employer/history">Saved to your history</Link>}
          />
        </div>
      )}
    </div>
  );
}
