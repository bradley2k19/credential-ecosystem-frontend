"use client";

import { QrCode } from "lucide-react";
import { useState, type FormEvent } from "react";
import { QrScannerDialog } from "@/components/QrScannerDialog";
import { VerificationRequestError, VerificationResult } from "@/components/VerificationResult";
import { ApiError, verifyCertificate, type CertificateVerificationResult } from "@/lib/api";
import { validateCertificateUid } from "@/lib/verification";

export function EmployerVerifyPanel() {
  const [certificateUid, setCertificateUid] = useState("");
  const [checkedUid, setCheckedUid] = useState("");
  const [result, setResult] = useState<CertificateVerificationResult | null>(null);
  const [validationError, setValidationError] = useState("");
  const [requestError, setRequestError] = useState<{ message: string; rateLimited: boolean; retryAfterSeconds: number | null; uid: string; method: "qr" | "manual_id" } | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isScanning, setIsScanning] = useState(false);

  function clearOutcome() {
    setResult(null);
    setValidationError("");
    setRequestError(null);
  }

  function handleChange(value: string) {
    setCertificateUid(value);
    // Never leave a verdict on screen next to a UID it wasn't produced for.
    clearOutcome();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const uid = certificateUid.trim();
    clearOutcome();

    const invalidReason = validateCertificateUid(uid);
    if (invalidReason) {
      setValidationError(invalidReason);
      return;
    }
    await runVerification(uid, "manual_id");
  }

  /** A scanned code is verified in place, recorded as a QR scan. */
  function handleScan(uid: string) {
    setIsScanning(false);
    setCertificateUid(uid);
    clearOutcome();
    void runVerification(uid, "qr");
  }

  async function runVerification(uid: string, method: "qr" | "manual_id") {
    setIsVerifying(true);
    try {
      const response = await verifyCertificate(uid, method);
      setCheckedUid(uid);
      setResult(response);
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

  return (
    <section className="space-y-6">
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-teal-700">Certificate verification</p>
        <h1 className="mt-2 text-3xl font-semibold text-slate-950">Verify a certificate</h1>
        <p className="mt-2 text-slate-600">Enter the certificate ID printed on the certificate, or scan its QR code, to check its details and current status.</p>
      </div>

      <form className="space-y-2" noValidate onSubmit={handleSubmit}>
        <label className="block text-sm font-medium text-slate-700" htmlFor="certificate-uid">Certificate ID</label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            aria-describedby={validationError ? "certificate-uid-error" : undefined}
            aria-invalid={validationError ? true : undefined}
            autoComplete="off"
            className={`min-w-0 flex-1 rounded-md border bg-white px-4 py-3 font-mono text-base text-slate-950 outline-none focus:ring-2 ${validationError ? "border-red-500 focus:border-red-600 focus:ring-red-100" : "border-slate-300 focus:border-teal-600 focus:ring-teal-100"}`}
            id="certificate-uid"
            onChange={(event) => handleChange(event.target.value)}
            placeholder="e.g. 3f2b8c1e-5a6d-4e7f-9a0b-1c2d3e4f5a6b"
            spellCheck={false}
            value={certificateUid}
          />
          <button className="rounded-md bg-teal-700 px-6 py-3 text-sm font-semibold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60" disabled={isVerifying} type="submit">
            {isVerifying ? "Verifying..." : "Verify"}
          </button>
          <button
            className="inline-flex items-center justify-center gap-2 rounded-md border border-teal-700 px-5 py-3 text-sm font-semibold text-teal-800 hover:bg-teal-50 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={isVerifying}
            onClick={() => setIsScanning(true)}
            type="button"
          >
            <QrCode aria-hidden="true" className="h-4 w-4" />
            Scan QR code
          </button>
        </div>
        {validationError && <p className="text-sm text-red-700" id="certificate-uid-error" role="alert">{validationError}</p>}
      </form>

      {requestError && (
        <VerificationRequestError
          checkedUid={requestError.uid}
          message={requestError.message}
          onRetry={() => { clearOutcome(); void runVerification(requestError.uid, requestError.method); }}
          rateLimited={requestError.rateLimited}
          retryAfterSeconds={requestError.retryAfterSeconds}
        />
      )}
      {result && <VerificationResult checkedUid={checkedUid} result={result} />}
      {isScanning && <QrScannerDialog onClose={() => setIsScanning(false)} onScan={handleScan} />}
    </section>
  );
}
