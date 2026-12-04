"use client";

import { clsx } from "clsx";
import { Ban, Check, Clock, CloudOff, OctagonAlert, RotateCw, SearchX, ShieldCheck, Timer, TriangleAlert, type LucideIcon } from "lucide-react";
import dynamic from "next/dynamic";
import { useEffect, useId, useState, type ReactNode } from "react";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { KeyValueList } from "@/components/ui/Block";
import { Button } from "@/components/ui/Button";
import { describeWait, type CertificateVerificationResult, type VerificationResult as VerificationOutcome } from "@/lib/api";
import { formatDate, formatMoment, formatTime } from "@/lib/format";

// The certificate renderer is heavy and only valid and revoked results draw one, so the verdict never waits for it.
const VerifiedCertificate = dynamic(() => import("@/components/certificate/VerifiedCertificate").then((module) => module.VerifiedCertificate), {
  ssr: false,
  loading: () => <div aria-label="Loading the certificate" className="aspect-[1.414] animate-pulse rounded-lg bg-neutral-100" role="status" />,
});

/**
 * How each of the five verdicts looks and what it says: one colour, one icon and its own words, so no two can be mistaken for
 * each other. `short` is the heavy word; `rest` completes it for screen readers. The wording is ours: server messages describe
 * mechanics that verifiers do not need.
 */
const verdicts: Record<VerificationOutcome, { short: string; rest?: string; explanation: string; next: string; icon: LucideIcon; rule: string; disc: string; title: string }> = {
  valid: {
    short: "Valid", rest: " certificate",
    explanation: "It matches its public blockchain record, has not been changed and has not been revoked.",
    next: "Compare these details with the copy you were given.",
    icon: ShieldCheck, rule: "border-success-700", disc: "rounded-full bg-success-700", title: "text-success-900",
  },
  revoked: {
    short: "Revoked", rest: " certificate",
    explanation: "The issuer withdrew this certificate. It is no longer a valid qualification.",
    next: "Do not accept it. Ask the holder for their current certificate.",
    icon: Ban, rule: "border-danger-700", disc: "rounded-full bg-danger-700", title: "text-danger-900",
  },
  tampered: {
    short: "Do not trust this certificate",
    explanation: "The stored certificate no longer matches the fingerprint recorded on the blockchain when it was issued.",
    next: "Contact the institution using details you find yourself, not ones on the certificate.",
    icon: OctagonAlert, rule: "border-danger-900", disc: "rounded-lg bg-danger-900", title: "text-danger-900",
  },
  "pending-chain": {
    short: "Not yet confirmed",
    explanation: "This certificate exists, but its public blockchain record is still being confirmed. This usually takes a few minutes.",
    next: "Do not rely on it yet. Check again later.",
    icon: Clock, rule: "border-warning-700", disc: "rounded-full bg-warning-700", title: "text-warning-900",
  },
  not_found: {
    short: "No certificate with this ID",
    explanation: "No certificate on this platform has the ID you entered.",
    next: "Check the ID for typing mistakes, or scan the QR code instead.",
    icon: SearchX, rule: "border-neutral-600", disc: "rounded-full bg-neutral-600", title: "text-neutral-900",
  },
};

/** The sheet of paper the certificate lies on. */
const sheetLook = { figure: "flex flex-col gap-3.5 bg-paper-2 p-4 @3xl:p-5", caption: "mono-label min-w-0 wrap-anywhere text-brass-dark", sheet: "@3xl:rotate-[1.5deg] bg-white p-2 shadow-md" };

/**
 * One verification outcome, on the employer's page and in the bulk dialog (the public page has PublicVerdict): the verdict on
 * the paper with a thick rule in its own colour, and no brass near it. It adapts to the width of its container, not of the
 * window. `heading` is the level of the verdict's title on the page around it; `actions` go under the verdict (check again,
 * another ID...).
 */
export function VerificationResult({ result, checkedUid, checkedAt, saved, heading: Heading = "h2", actions }: {
  result: CertificateVerificationResult;
  checkedUid: string;
  /** When the answer arrived (ms). */
  checkedAt?: number;
  /** Where the check was kept. */
  saved?: ReactNode;
  heading?: "h1" | "h2" | "h3";
  actions?: ReactNode;
}) {
  const titleId = useId();
  const verdict = verdicts[result.result];
  if (!verdict) return null;

  const Icon = verdict.icon;
  const isTampered = result.result === "tampered";
  // Tampered results show no details: the stored ones may have been altered. The service no longer sends them, and any
  // that arrive anyway are ignored.
  const details = isTampered || result.result === "not_found" ? undefined : result.certificate;
  // Tampered, pending and not-found results never draw a certificate, so untrusted or unconfirmed data is never shown as one.
  const render = result.result === "valid" || result.result === "revoked" ? result.render : undefined;

  return (
    <div className="@container" data-verdict={result.result}>
      <div className={clsx("grid gap-x-11 gap-y-7", render && "@3xl:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]")}>
        <section aria-labelledby={titleId} className="flex min-w-0 max-w-3xl flex-col gap-5">
          <div className="flex flex-col gap-1.5">
            {checkedAt !== undefined && <p className="mono-label text-neutral-600">Result · checked {formatMoment(checkedAt)}{saved && <> · {saved}</>}</p>}
            <CheckedId uid={checkedUid} />
          </div>
          <div className={clsx("border-l-8 pl-4 @3xl:pl-[22px]", verdict.rule)}>
            <div className="flex items-center gap-3.5 @3xl:gap-5">
              <span aria-hidden="true" className={clsx("flex size-11 shrink-0 items-center justify-center text-white @3xl:size-16", verdict.disc)}><Icon className="size-6 @3xl:size-9" strokeWidth={1.9} /></span>
              <Heading className={clsx("min-w-0 display-heavy", verdict.rest ? "text-[56px]/[0.9] @3xl:text-[88px]/[0.88]" : "text-[32px]/[1.02] @3xl:text-[46px]/[1]", verdict.title)} id={titleId}>
                <span className="title-line"><span>{verdict.short}<span className="sr-only">{verdict.rest}</span>.</span></span>
              </Heading>
            </div>
            <p className="mt-3.5 max-w-[560px] text-[17px]/[26px] @3xl:text-[19px]/[28px]">{verdict.explanation}</p>
          </div>

          {isTampered && (
            <div className="flex flex-col gap-1.5 border-l-[3px] border-danger-900 bg-danger-50 px-5 py-4 text-[15px]/[23px] text-danger-900" role="alert">
              <p className="font-semibold">Data integrity warning</p>
              <p>Its contents may have been altered after issue. We are not showing its details so that altered information cannot be mistaken for the real certificate.</p>
            </div>
          )}
          {result.result === "revoked" && <ReasonStrip result={result} />}
          {details && (
            <KeyValueList
              items={[
                { label: "Student", value: details.studentName },
                { label: "Student number", value: details.studentNumber },
                { label: "Certificate", value: details.certificateType },
                { label: "Programme", value: details.programName },
                ...(details.classification ? [{ label: "Classification", value: details.classification }] : []),
                { label: "Institution", value: details.institutionName },
                { label: "Issued", value: formatDate(details.issueDate) },
              ]}
            />
          )}
          <p className="grid gap-x-4 gap-y-1 text-[17px]/[26px] font-semibold sm:grid-cols-[9.5rem_minmax(0,1fr)]"><span className={clsx("mono-label pt-1.5", verdict.title)}>Next<span className="sr-only">: </span></span><span>{verdict.next}</span></p>
          {result.result === "valid" && (
            <details className="text-[15px]/[23px] text-neutral-700">
              <summary className="w-fit rounded-sm font-semibold text-neutral-900">How was this checked?</summary>
              <p className="mt-2 max-w-[640px]">We compared the certificate held by the institution with a fingerprint written to a public ledger when it was issued. Nobody, including the institution, can change that public record afterwards.</p>
            </details>
          )}
          {isTampered && <NoDrawing>No certificate image is shown for this result.</NoDrawing>}
          {result.result === "pending-chain" && <NoDrawing>The certificate image appears once confirmation is complete.</NoDrawing>}
          {actions}
        </section>

        {render && (
          <div className="min-w-0 self-start bg-paper-2">
            {/* Whatever goes wrong here, even while loading the code that draws it, the verdict stays. */}
            <ErrorBoundary
              fallback={() => <p className="m-4 border border-line bg-white px-4 py-3 text-body-sm text-neutral-700" data-certificate-unavailable="">The certificate image could not be shown. The verification result is not affected.</p>}
              name="verified certificate"
              resetKeys={[render]}
            >
              <VerifiedCertificate look={sheetLook} render={render} revoked={result.result === "revoked"} />
            </ErrorBoundary>
            <p className="mx-4 mt-2 mb-5 border-l-[3px] border-brass pl-3 text-body-sm text-neutral-700 @3xl:mx-5" data-authoritative-note="">
              This is how the certificate was issued. Only the verification result above is authoritative. If you were given a printed or digital copy, compare it with this one.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

/** Why a certificate was revoked, and what the blockchain says about it, on a charcoal strip. The verdict stays on the paper. */
function ReasonStrip({ result }: { result: CertificateVerificationResult }) {
  return (
    <div className="flex flex-col gap-2 bg-charcoal px-5 py-[18px] text-on-charcoal">
      <p className="relative text-[17px]/6 sm:grid sm:grid-cols-[8.5rem_minmax(0,1fr)] sm:gap-x-4"><span className="mono-label pt-1 text-brass-light max-sm:mb-1 max-sm:block">Reason given by the issuer</span><span className="sr-only">: </span><span className="font-semibold wrap-anywhere">{result.revokedReason || "No reason was given."}</span></p>
      {result.revocation && (
        <div className="flex flex-col gap-2 text-body-sm sm:pl-[9.5rem]" data-revocation-status="">
          {result.revocation.statusMismatch && (
            <p className="flex gap-2 font-semibold text-danger-200" data-status-mismatch=""><TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />The issuer’s records and the blockchain disagree; treat it as revoked.</p>
          )}
          {result.revocation.onChain ? (
            <p className="flex gap-2 text-on-charcoal-muted"><Check aria-hidden="true" className="mt-0.5 size-4 shrink-0" strokeWidth={2.5} />Revocation confirmed on the blockchain.</p>
          ) : (
            <p className="flex gap-2 text-warning-300"><Clock aria-hidden="true" className="mt-0.5 size-4 shrink-0" strokeWidth={2.5} />Recorded by the issuer; blockchain confirmation is pending.</p>
          )}
        </div>
      )}
    </div>
  );
}

function CheckedId({ uid, label = "Certificate ID checked" }: { uid: string; label?: string }) {
  return (
    <p className="text-body-sm text-neutral-600">
      {label}<span className="sr-only">: </span>
      <span className="block font-mono text-code break-all text-neutral-900 @3xl:ml-2 @3xl:inline">{uid}</span>
    </p>
  );
}

/** Where a drawn certificate would be, for results that never show one. */
function NoDrawing({ children }: { children: ReactNode }) {
  return <p className="border border-dashed border-neutral-300 px-4 py-5 text-center text-body-sm text-neutral-600">{children}</p>;
}

/** The same on the public page, in a white box. */
export function Revocation({ result }: { result: CertificateVerificationResult }) {
  return (
    <div className="flex flex-col gap-2.5 border-t border-danger-100 px-4 py-3.5 text-body-sm @3xl:px-6">
      <p><span className="text-neutral-600">Reason given by the issuer</span><span className="sr-only">: </span><span className="block font-semibold wrap-anywhere">{result.revokedReason || "No reason was given."}</span></p>
      {result.revocation && (
        <div className="flex flex-col gap-2" data-revocation-status="">
          {result.revocation.statusMismatch && (
            <p className="flex gap-2 rounded-md border border-danger-200 bg-danger-50 px-3 py-2.5 font-semibold text-danger-900" data-status-mismatch="">
              <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              The issuer’s records and the blockchain disagree; treat it as revoked.
            </p>
          )}
          {result.revocation.onChain ? (
            <p className="flex gap-2 text-success-700"><Check aria-hidden="true" className="mt-0.5 size-4 shrink-0" strokeWidth={2.5} />Revocation confirmed on the blockchain.</p>
          ) : (
            <p className="flex gap-2 text-warning-700"><Clock aria-hidden="true" className="mt-0.5 size-4 shrink-0" strokeWidth={2.5} />Recorded by the issuer; blockchain confirmation is pending.</p>
          )}
        </div>
      )}
    </div>
  );
}

// ----- Not a verdict -----

/**
 * The frame of everything that is not an answer about a certificate: no band, a dashed border, an outlined square
 * icon, centred text. Nothing in it may be read as "invalid" or "not found".
 */
export function NoAnswer({ icon: Icon, title, heading: Heading = "h2", children, ...data }: {
  icon: LucideIcon;
  title: string;
  heading?: "h1" | "h2" | "h3";
  children: ReactNode;
  [data: `data-${string}`]: string | undefined;
}) {
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className="mx-auto flex w-full max-w-lg flex-col items-center gap-3 rounded-xl border-2 border-dashed border-neutral-300 bg-white px-[18px] py-6 text-center md:p-8" role="alert" {...data}>
      <span aria-hidden="true" className="flex size-[52px] items-center justify-center rounded-xl border-2 border-neutral-600 text-neutral-600"><Icon className="size-[26px]" /></span>
      <Heading className="font-serif text-[20px]/[28px] font-semibold" id={titleId}>{title}</Heading>
      {children}
    </section>
  );
}

/**
 * The check did not finish, or the service asked to wait. Neither says anything about the certificate. Nothing is ever
 * retried by itself: after a rate limit, the button only comes back once the wait is over.
 */
export function VerificationRequestError({ message, rateLimited = false, retryAfterSeconds = null, checkedUid, onRetry, heading }: {
  /** What went wrong, from the API client. For a rate limit it already says when to try again. */
  message: string;
  rateLimited?: boolean;
  retryAfterSeconds?: number | null;
  checkedUid?: string;
  onRetry?: () => void;
  heading?: "h1" | "h2" | "h3";
}) {
  if (rateLimited) return <RateLimited heading={heading} message={message} onRetry={onRetry} retryAfterSeconds={retryAfterSeconds} />;
  return (
    <NoAnswer data-not-completed="" heading={heading} icon={CloudOff} title="The check did not finish">
      <p className="text-[15px]/[22px] text-neutral-700">A network or server problem interrupted it. <strong className="font-semibold">This tells you nothing about the certificate</strong>, good or bad.</p>
      {checkedUid && <CheckedId label="ID you entered" uid={checkedUid} />}
      {onRetry && <Button className="mt-1" fullWidth icon={<RotateCw aria-hidden="true" className="size-[18px]" />} onClick={onRetry} size="lg" variant="primary">Try the check again</Button>}
      <p className="text-code text-neutral-600"><span className="block">{message.replace(/[.\s]*$/, ".")}</span>If it keeps happening, check your connection or try again in a few minutes.</p>
    </NoAnswer>
  );
}

function RateLimited({ message, retryAfterSeconds, onRetry, heading }: { message: string; retryAfterSeconds: number | null; onRetry?: () => void; heading?: "h1" | "h2" | "h3" }) {
  // When checking is allowed again, or null when the service did not say.
  const [readyAt] = useState(() => (retryAfterSeconds ? Date.now() + retryAfterSeconds * 1000 : null));
  const [waiting, setWaiting] = useState(readyAt !== null);

  useEffect(() => {
    if (readyAt === null) return;
    const timer = window.setTimeout(() => setWaiting(false), Math.max(0, readyAt - Date.now()));
    return () => window.clearTimeout(timer);
  }, [readyAt]);

  return (
    <NoAnswer data-rate-limited="" heading={heading} icon={Timer} title="Please wait before checking again">
      <p className="text-[15px]/[22px] text-neutral-700">There have been a lot of checks from this connection in a short time. <strong className="font-semibold">This tells you nothing about the certificate.</strong></p>
      {readyAt !== null && retryAfterSeconds ? (
        <p className="flex w-full flex-col gap-0.5 rounded-lg bg-neutral-50 px-4 py-3 text-code text-neutral-600">
          {waiting ? "You can check again in about" : "You can check again now"}
          {waiting && <span className="text-h1 text-neutral-900">{describeWait(retryAfterSeconds).replace(/^about /, "")}</span>}
          {waiting && <span>from {formatTime(readyAt)}</span>}
        </p>
      ) : (
        <p className="text-body-sm text-neutral-700">{message}</p>
      )}
      {onRetry && (
        <Button disabled={waiting} fullWidth onClick={onRetry} size="lg" variant="primary">
          {waiting && readyAt !== null ? `Check again at ${formatTime(readyAt, { zone: false })}` : "Check again"}
        </Button>
      )}
      <p className="text-code text-neutral-600">We will not retry on our own.</p>
    </NoAnswer>
  );
}
