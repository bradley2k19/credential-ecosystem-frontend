import { clsx } from "clsx";
import { Ban, Check, Clock, OctagonAlert, SearchX, ShieldCheck, X, type LucideIcon } from "lucide-react";
import dynamic from "next/dynamic";
import { useId, type CSSProperties, type ReactNode } from "react";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { Guilloche } from "@/components/public/Guilloche";
import { Revocation } from "@/components/VerificationResult";
import type { CertificateVerificationResult, VerificationResult } from "@/lib/api";
import { formatDate, formatDayShort, formatMoment } from "@/lib/format";
import motion from "./display.module.css";

const VerifiedCertificate = dynamic(() => import("@/components/certificate/VerifiedCertificate").then((module) => module.VerifiedCertificate), { ssr: false, loading: () => <div className="aspect-[1.2] animate-pulse bg-paper-2" /> });

const label = clsx(motion.label, "text-brass-dark");
const wait = (ms: number) => ({ "--wait": `${ms}ms` }) as CSSProperties;

/**
 * How each verdict looks and what it says on the public page: one colour, one icon and its own words. `short` is the heavy
 * word; `rest` completes it for screen readers. Brass never appears inside the verdict.
 */
const verdicts: Record<VerificationResult, { short: string; rest?: string; size: string; explanation: ReactNode; icon: LucideIcon; rule: string; disc: string; title: string; next: [string, string?][] }> = {
  valid: {
    short: "Valid", rest: " certificate", size: "text-[clamp(76px,9.7vw,140px)]/[0.9]",
    explanation: <>Genuine, unchanged since it was issued, and <span className={motion.accent}>not withdrawn.</span></>,
    icon: ShieldCheck, rule: "border-success-700", disc: "rounded-full bg-success-700", title: "text-success-900",
    next: [
      ["Compare the name, award and date with the copy you were given.", "If anything differs, the copy is not this certificate."],
      ["Check who issued it.", "Only institutions vetted by the platform can issue certificates here."],
      ["Keep this page’s address.", "Anyone can open it later, and the certificate is checked again."],
    ],
  },
  revoked: {
    short: "Revoked", rest: " certificate", size: "text-[clamp(58px,8vw,116px)]/[0.9]",
    explanation: "The issuer withdrew this certificate. It is no longer a valid qualification.",
    icon: Ban, rule: "border-danger-700", disc: "rounded-full bg-danger-700", title: "text-danger-900",
    next: [["Do not accept it."], ["Ask the holder for their current certificate.", "The institution may have issued a corrected one."]],
  },
  tampered: {
    short: "Do not trust this certificate", size: "text-[clamp(40px,5vw,72px)]/[0.98]",
    explanation: "The stored certificate no longer matches the fingerprint recorded on the blockchain when it was issued.",
    icon: OctagonAlert, rule: "border-danger-900", disc: "rounded-lg bg-danger-900", title: "text-danger-900",
    next: [["Do not rely on it."], ["Contact the institution using details you find yourself, not ones on the certificate."]],
  },
  "pending-chain": {
    short: "Not yet confirmed", size: "text-[clamp(46px,6vw,88px)]/[0.95]",
    explanation: "This certificate exists, but its public blockchain record is still being confirmed. This usually takes a few minutes.",
    icon: Clock, rule: "border-warning-700", disc: "rounded-full bg-warning-700", title: "text-warning-900",
    next: [["Do not rely on it yet."], ["Check again later.", "The answer changes by itself once the record is confirmed."]],
  },
  not_found: {
    short: "No certificate with this ID", size: "text-[clamp(40px,5vw,72px)]/[0.98]",
    explanation: "No certificate on this platform has the ID you entered.",
    icon: SearchX, rule: "border-neutral-600", disc: "rounded-full bg-neutral-600", title: "text-neutral-900",
    next: [["Check the ID for typing mistakes.", "It has 36 characters: letters, numbers and hyphens."], ["Or scan the QR code instead."]],
  },
};

/** The charcoal strip on top: which ID, and when it was checked. The stamp says only that a check was made. */
export function CheckedStrip({ uid, checkedAt, status }: { uid: string; checkedAt?: number; status: string }) {
  return (
    <div className="bg-charcoal text-on-charcoal on-charcoal">
      <div className="display-column flex items-center justify-between gap-8 py-6 md:pt-[30px] md:pb-[34px]">
        <div className="flex min-w-0 flex-col gap-2.5">
          <p className={clsx(motion.label, "text-brass-light")}>{checkedAt ? `Verification result · checked ${formatMoment(checkedAt)}` : status}</p>
          <p className="font-mono text-[17px]/7 tracking-[0.04em] break-all md:text-[26px]/9"><span className="sr-only">Certificate ID checked: </span>{uid}</p>
          {checkedAt !== undefined && <p className="text-[15px]/[22px] text-on-charcoal-muted">Checked live against the public record when this page opened.</p>}
        </div>
        {checkedAt !== undefined && (
          <svg aria-hidden="true" className={clsx("size-[150px] shrink-0 -rotate-10 max-md:hidden", motion.stamp)} fill="none" stroke="var(--brass-light)" viewBox="0 0 150 150">
            <circle cx="75" cy="75" r="70" strokeWidth="2" />
            <circle cx="75" cy="75" r="44" />
            <path d="M75 75m-53 0a53 53 0 1 1 106 0a53 53 0 1 1 -106 0" id="checked-ring" stroke="none" />
            <text className={motion.label} fill="var(--brass-light)" fontSize="11" stroke="none" style={{ fontSize: 11 }}><textPath href="#checked-ring" textLength="326">CHECKED · TESTAMUR · {formatDayShort(checkedAt)} · </textPath></text>
            <g transform="translate(75 75) scale(0.78) translate(-24 -24)"><path d="M7 7H41V16.5H39.5C39.1 13.6 38 12.2 35.4 12.2H12.6C10 12.2 8.9 13.6 8.5 16.5H7Z" fill="var(--brass-light)" stroke="none" /><path d="M14 30l10 10V10" strokeMiterlimit={10} strokeWidth={5} /></g>
          </svg>
        )}
      </div>
    </div>
  );
}

/** A verdict on paper, what it rests on, and what to do next. `actions` go under the explanation. */
export function PublicVerdict({ result, actions }: { result: CertificateVerificationResult; actions?: ReactNode }) {
  const titleId = useId();
  const verdict = verdicts[result.result];
  if (!verdict) return null;
  const Icon = verdict.icon;
  const isTampered = result.result === "tampered";
  // Tampered results show no details: the stored ones may have been altered. The service no longer sends them, and any
  // that arrive anyway are ignored. Only valid and revoked results ever draw a certificate.
  const details = isTampered || result.result === "not_found" ? undefined : result.certificate;
  const render = result.result === "valid" || result.result === "revoked" ? result.render : undefined;
  const rows: [string, string | null | undefined][] = details ? [
    ["Graduate", details.studentName],
    ["Student number", details.studentNumber],
    ["Award", details.certificateType],
    ["Programme", details.programName],
    ["Classification", details.classification],
    ["Institution", details.institutionName],
    ["Issued", formatDate(details.issueDate)],
    ["Status", result.result === "valid" ? "In force · never withdrawn" : result.result === "revoked" ? "Withdrawn by the issuer" : null],
  ] : [];

  return (
    <div className="display-column grid gap-x-14 gap-y-10 py-9 md:pt-[52px] md:pb-16 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]" data-verdict={result.result}>
      <section aria-labelledby={titleId} className="flex min-w-0 flex-col gap-6 md:gap-[30px]">
        <div className={clsx("flex items-center gap-4 border-l-8 pl-4 md:gap-[26px] md:pl-[26px]", verdict.rule)}>
          <span aria-hidden="true" className={clsx("flex size-[60px] shrink-0 items-center justify-center text-white md:size-[92px]", verdict.disc, motion.pin)}><Icon className="size-8 md:size-12" strokeWidth={1.8} /></span>
          <h1 className={clsx(motion.heavy, verdict.size, verdict.title)} id={titleId}><span className={motion.line}><span>{verdict.short}<span className="sr-only">{verdict.rest}</span>.</span></span></h1>
        </div>
        <p className="max-w-[600px] text-[19px]/[29px] md:text-[22px]/[32px]">{verdict.explanation}</p>
        {isTampered && (
          <div className="flex flex-col gap-1.5 border-l-[3px] border-danger-900 bg-danger-50 px-5 py-4 text-body text-danger-900" role="alert">
            <p className="font-semibold">Data integrity warning</p>
            <p>Its contents may have been altered after issue. We are not showing its details so that altered information cannot be mistaken for the real certificate.</p>
          </div>
        )}
        {result.result === "revoked" && <div className="border border-danger-200 bg-white"><Revocation result={result} /></div>}
        {actions && <div className="flex w-full max-w-lg flex-col gap-3">{actions}</div>}
        {result.result !== "not_found" && <Evidence outcome={isTampered ? "different" : result.result === "pending-chain" ? "waiting" : "identical"} />}
        {rows.length > 0 && (
          <dl className="border-b border-line">
            {rows.map(([term, value]) => value && (
              <div className="grid gap-x-5 gap-y-1 border-t border-line py-3.5 sm:grid-cols-[170px_minmax(0,1fr)]" key={term}>
                <dt className={clsx(label, "sm:pt-[7px]")}>{term}</dt>
                <dd className="text-[18px]/7 font-semibold wrap-anywhere md:text-[20px]/7">{value}</dd>
              </div>
            ))}
          </dl>
        )}
      </section>

      <div className="flex min-w-0 flex-col gap-[30px]">
        {render && (
          <div className="border-t-2 border-charcoal bg-paper-2 p-4 md:p-6 md:pb-5">
            {/* Whatever goes wrong here, even while loading the code that draws it, the verdict stays. */}
            <ErrorBoundary
              fallback={() => <p className="border border-line bg-white px-4 py-3 text-body-sm text-neutral-700" data-certificate-unavailable="">The certificate image could not be shown. The verification result is not affected.</p>}
              name="verified certificate"
              resetKeys={[render]}
            >
              <VerifiedCertificate look={{ figure: "flex flex-col gap-4", caption: label, sheet: "md:rotate-[1.5deg] bg-white p-2 md:p-3.5 shadow-md" }} render={render} revoked={result.result === "revoked"} />
            </ErrorBoundary>
            <p className="mt-6 border-l-[3px] border-brass pl-3.5 text-[15px]/[23px] text-neutral-700" data-authoritative-note="">This is how the certificate was issued. Only the verification result above is authoritative. If you were given a printed or digital copy, compare it with this one.</p>
          </div>
        )}
        {!render && result.result !== "not_found" && result.result !== "valid" && <p className="border border-dashed border-neutral-300 px-4 py-5 text-center text-body-sm text-neutral-600">{result.result === "pending-chain" ? "The certificate image appears once confirmation is complete." : "No certificate image is shown for this result."}</p>}
        <section aria-label="What to do next">
          <h2 className={label}>What to do next</h2>
          <ol className="mt-2.5">
            {verdict.next.map(([action, why], index) => (
              <li className="grid grid-cols-[52px_minmax(0,1fr)] gap-3 border-t border-line py-4" key={action}>
                <span aria-hidden="true" className={clsx(motion.heavy, "text-[30px]/none")}>0{index + 1}</span>
                <div><p className="text-[17px]/6 font-semibold">{action}</p>{why && <p className="mt-0.5 text-[15px]/[22px] text-neutral-700">{why}</p>}</div>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}

const evidence = {
  identical: { text: "Identical. One changed letter in the certificate and these would differ.", Icon: Check, tone: "text-sidebar-success", stored: "bg-sidebar-success", ledger: "bg-sidebar-success" },
  different: { text: "They are different. What is stored now is not what was recorded.", Icon: X, tone: "text-danger-200", stored: "bg-danger-200", ledger: "bg-on-charcoal-muted" },
  waiting: { text: "Nothing to compare with yet: the public ledger has not confirmed its fingerprint.", Icon: Clock, tone: "text-warning-300", stored: "bg-on-charcoal-muted", ledger: "" },
};

/**
 * What the verdict rests on: whether the stored and the public fingerprint agree. The service returns the outcome, not the
 * fingerprints, so the eight blocks are drawn without characters: none are invented.
 */
function Evidence({ outcome }: { outcome: keyof typeof evidence }) {
  const { text, Icon, tone, stored, ledger } = evidence[outcome];
  return (
    <section aria-label="The evidence" className="relative flex flex-col gap-4 overflow-hidden bg-charcoal px-5 py-6 text-on-charcoal md:px-7" data-evidence={outcome}>
      <Guilloche className="absolute -top-[240px] -right-[220px] size-[520px] max-w-none" opacity={0.16} />
      <div className="relative flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1"><h2 className={clsx(motion.label, "text-brass-light")}>The evidence · SHA-256 fingerprint</h2><span aria-hidden="true" className={clsx(motion.label, "text-on-charcoal-muted max-sm:hidden")}>8 blocks · 64 characters</span></div>
      <div aria-hidden="true" className="relative flex flex-col gap-3">
        {[["Stored by the university", stored], ["On the public ledger", ledger]].map(([name, colour]) => (
          <div className="grid items-center gap-x-4 gap-y-1.5 sm:grid-cols-[170px_minmax(0,1fr)]" key={name}>
            <span className="text-body-sm text-on-charcoal-muted">{name}</span>
            <span className="grid grid-cols-8 gap-1.5">
              {Array.from({ length: 8 }, (_, index) => (
                <span className="h-5 border-b-2 border-charcoal-800 bg-white/5" key={index}>{colour && <span className={clsx("block h-full", colour, motion.fade)} style={wait(400 + index * 130)} />}</span>
              ))}
            </span>
          </div>
        ))}
      </div>
      <p className={clsx("relative flex gap-2.5 text-[17px]/6 font-semibold", tone)}><Icon aria-hidden="true" className="mt-0.5 size-[18px] shrink-0" strokeWidth={3} />{text}</p>
    </section>
  );
}
