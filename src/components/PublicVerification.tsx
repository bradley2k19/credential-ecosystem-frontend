"use client";

import { LoaderCircle, RotateCw, Unlink } from "lucide-react";
import { useEffect, useState } from "react";
import { PublicVerifyForm } from "@/components/PublicVerifyForm";
import { Button } from "@/components/ui/Button";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { NoAnswer, VerificationRequestError, VerificationResult } from "@/components/VerificationResult";
import { ApiError, verifyCertificate, type CertificateVerificationResult } from "@/lib/api";
import { normaliseCertificateUid, validateCertificateUid } from "@/lib/verification";

type VerificationState =
  | { status: "loading" }
  | { status: "done"; result: CertificateVerificationResult; checkedAt: number }
  | { status: "error"; message: string; rateLimited: boolean; retryAfterSeconds: number | null };

// Every call is recorded as a verification, so a remount (React strict mode in development) must reuse the
// request already in flight instead of logging the same check twice.
const inFlight = new Map<string, Promise<CertificateVerificationResult>>();

function verifyOnce(certificateUid: string, method: "qr" | "manual_id", attempt: number) {
  const key = `${certificateUid}|${method}|${attempt}`;
  let pending = inFlight.get(key);
  if (!pending) {
    pending = verifyCertificate(certificateUid, method).finally(() => inFlight.delete(key));
    inFlight.set(key, pending);
  }
  return pending;
}

/** The result page. Mount it with a key per certificate ID: a verdict must never outlive the ID it belongs to. */
export function PublicVerification({ certificateUid, method }: { certificateUid: string; method: "qr" | "manual_id" }) {
  const [state, setState] = useState<VerificationState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const uid = normaliseCertificateUid(certificateUid);
  const invalidReason = validateCertificateUid(uid);

  useEffect(() => {
    if (invalidReason) return;
    let active = true;
    verifyOnce(uid, method, attempt)
      .then((result) => { if (active) setState({ status: "done", result, checkedAt: Date.now() }); })
      .catch((error: unknown) => {
        if (!active) return;
        setState({
          status: "error",
          // fetch rejects with a TypeError when the service can't be reached at all.
          message: error instanceof ApiError ? error.message : "The verification service could not be reached.",
          rateLimited: error instanceof ApiError && error.isRateLimited,
          retryAfterSeconds: error instanceof ApiError ? error.retryAfterSeconds : null,
        });
      });
    return () => { active = false; };
  }, [attempt, invalidReason, method, uid]);

  function handleRetry() {
    setState({ status: "loading" });
    setAttempt((current) => current + 1);
  }

  if (invalidReason) {
    return (
      <NoAnswer heading="h1" icon={Unlink} title="This link has no valid certificate ID">
        <p className="text-[15px]/[22px] text-neutral-700">Nothing was checked, so <strong className="font-semibold">this tells you nothing about any certificate.</strong> Scan the QR code again, or enter the ID printed on the certificate.</p>
        <div className="w-full text-left"><PublicVerifyForm /></div>
      </NoAnswer>
    );
  }

  return (
    // One live region for the whole check, so the verdict is read out when it replaces "Checking".
    <div aria-live="polite">
      {state.status === "loading" ? (
        <Checking />
      ) : state.status === "error" ? (
        <VerificationRequestError checkedUid={uid} heading="h1" message={state.message} onRetry={handleRetry} rateLimited={state.rateLimited} retryAfterSeconds={state.retryAfterSeconds} />
      ) : (
        <div className="relative">
          {(state.result.result === "valid" || state.result.result === "revoked") && (
            <ButtonLink className="absolute top-0 right-0 max-md:hidden" href="/verify">Check another certificate</ButtonLink>
          )}
          <VerificationResult
            actions={state.result.result === "not_found" ? (
              <PublicVerifyForm initialUid={uid} onSameUid={handleRetry} />
            ) : state.result.result === "pending-chain" ? (
              <>
                <Button fullWidth icon={<RotateCw aria-hidden="true" className="size-[18px]" />} onClick={handleRetry} size="lg" variant="primary">Check again</Button>
                <ButtonLink fullWidth href="/verify" size="lg">Check another certificate</ButtonLink>
              </>
            ) : state.result.result === "tampered" ? (
              <ButtonLink fullWidth href="/verify" size="lg">Check another certificate</ButtonLink>
            ) : undefined}
            checkedAt={state.checkedAt}
            checkedUid={uid}
            heading="h1"
            result={state.result}
          />
          {(state.result.result === "valid" || state.result.result === "revoked") && (
            <ButtonLink className="mt-4 md:hidden" fullWidth href="/verify" size="lg">Check another certificate</ButtonLink>
          )}
        </div>
      )}
    </div>
  );
}

/** While the answer is not known: neutral colours only, never a verdict's. */
function Checking() {
  return (
    <div className="mx-auto flex min-h-72 w-full max-w-lg flex-col items-center justify-center gap-3 rounded-xl border border-neutral-100 bg-white p-6 text-center" role="status">
      <LoaderCircle aria-hidden="true" className="size-9 animate-spin text-brand-700" />
      <h1 className="text-h3">Checking the certificate…</h1>
      <p className="max-w-72 text-body-sm text-neutral-700">Comparing it with its public record. This usually takes a second or two.</p>
    </div>
  );
}
