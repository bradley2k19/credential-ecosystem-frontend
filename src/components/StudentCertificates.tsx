"use client";

import { clsx } from "clsx";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type CSSProperties } from "react";
import { publicRecordNote, publicRecordState, StudentCertificatePills } from "@/components/StudentCertificateBadges";
import { Aside, Figure, Figures } from "@/components/ui/Block";
import { buttonStyles } from "@/components/ui/Button";
import { Accent, PageHeader } from "@/components/ui/PageHeader";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states";
import { getStudentCertificates, getStudentCorrectionRequests, type StudentCertificate } from "@/lib/api";
import { formatDateShort } from "@/lib/format";

export function StudentCertificates() {
  const [certificates, setCertificates] = useState<StudentCertificate[] | null>(null);
  // The certificates that a corrected one replaces.
  const [replaced, setReplaced] = useState<Set<string>>(new Set());
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    void getStudentCertificates()
      .then((response) => { if (active) setCertificates(response.certificates); })
      .catch((requestError: unknown) => {
        if (active) setError(requestError instanceof Error ? requestError.message : "Your certificates could not be loaded.");
      });
    // Only adds the word "Replaced"; the list is complete without it.
    void getStudentCorrectionRequests()
      .then((response) => { if (active) setReplaced(new Set(response.correctionRequests.filter((request) => request.replacement).map((request) => request.certificate.id))); })
      .catch(() => undefined);
    return () => { active = false; };
  }, [attempt]);

  function retry() {
    setError("");
    setAttempt((current) => current + 1);
  }

  const active = certificates?.filter((certificate) => certificate.status !== "REVOKED") ?? [];
  const unrecorded = active.filter((certificate) => publicRecordState(certificate) !== "confirmed");
  const revoked = certificates?.filter((certificate) => certificate.status === "REVOKED") ?? [];
  const replacedCount = revoked.filter((certificate) => replaced.has(certificate.id)).length;
  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        description="Open a certificate to download it, share it or ask for a correction."
        detail={certificates?.[0]?.institutionName}
        lines={["Your certificates,", <Accent key="accent">ready to show.</Accent>]}
      />
      {error ? (
        <ErrorState onRetry={retry} title="Your certificates could not be loaded">{error}</ErrorState>
      ) : certificates?.length === 0 ? (
        <div className="border-t-2 border-charcoal">
          <EmptyState drawing="certificate" title="No certificates yet">When your institution issues you one, it appears here and you get a notification.</EmptyState>
        </div>
      ) : (
        <>
          <Figures>
            <Figure hint="valid today" label="Active" loading={!certificates} value={active.length} />
            <Figure hint={unrecorded.some((certificate) => publicRecordState(certificate) !== "pending") ? "not on public record yet" : "takes a few minutes"} label="Being recorded" loading={!certificates} value={unrecorded.length} />
            <Figure hint={replacedCount > 0 ? `${replacedCount} replaced by a corrected one` : "withdrawn by the institution"} label="Revoked" loading={!certificates} value={revoked.length} />
          </Figures>
          <ul aria-busy={!certificates || undefined} className="border-b border-line">
            {certificates ? certificates.map((certificate, index) => (
              <li className="row-in border-t border-line" key={certificate.id} style={{ "--row": index } as CSSProperties}><CertificateRow certificate={certificate} index={index} replaced={replaced.has(certificate.id)} /></li>
            )) : [0, 1, 2].map((index) => <li className="border-t border-line" key={index}><RowSkeleton /></li>)}
          </ul>
          {!certificates && <p className="sr-only" role="status">Loading your certificates</p>}
          {certificates && <Aside><strong className="font-semibold text-neutral-900">On public record</strong> means that anyone can check the certificate against its public fingerprint.</Aside>}
        </>
      )}
    </div>
  );
}

const rowGrid = "grid items-center gap-x-7 gap-y-3 py-5 md:grid-cols-[130px_minmax(0,1fr)_104px] lg:grid-cols-[150px_minmax(0,1fr)_230px_104px]";
// Sheets of paper on a table are never quite straight.
const tilts = ["-rotate-[1.5deg]", "rotate-1", "-rotate-[0.5deg]"];

/** One certificate: the whole row is its link. */
function CertificateRow({ certificate, index, replaced }: { certificate: StudentCertificate; index: number; replaced: boolean }) {
  const revoked = certificate.status === "REVOKED";
  const note = publicRecordNote(certificate);
  return (
    <Link className={clsx(rowGrid, "group rounded-sm hover:bg-paper-2/60", revoked && "text-neutral-600")} href={`/student/certificates/${certificate.id}`}>
      <CertificateDrawing faded={revoked} tilt={tilts[index % tilts.length]} />
      <span className="min-w-0">
        <span className="mono-label block text-brass-dark">{certificate.institutionName}</span>
        <span className="mt-1.5 block display-heavy text-[26px]/[1.08] wrap-anywhere lg:text-[30px]/[1.05]">{certificate.certificateType}</span>
        <span className="mt-1.5 block text-body wrap-anywhere text-neutral-700">{certificate.programName} · issued {formatDateShort(certificate.issueDate)}</span>
      </span>
      <span className="flex flex-col items-start gap-2 md:max-lg:col-start-2 md:max-lg:row-start-2">
        <span className="flex flex-wrap gap-1.5"><StudentCertificatePills certificate={certificate} replaced={replaced} /></span>
        {note && <span className="text-code text-warning-700">{note}</span>}
        {replaced && revoked && <span className="text-code text-neutral-600">A corrected certificate replaces it.</span>}
      </span>
      {revoked
        ? <span className="text-link justify-self-start text-[15px]/[22px] font-semibold md:justify-self-end md:max-lg:row-start-1">Open</span>
        : <span className={clsx(buttonStyles({ size: "lg", variant: "primary" }), "rounded-none! group-hover:bg-brand-800 md:max-lg:row-start-1")}>Open<ArrowRight aria-hidden="true" className="size-4" strokeWidth={2.5} /></span>}
    </Link>
  );
}

/** A sign for "certificate", the same for every one: the real drawing is on the certificate's own page. Not on phones. */
function CertificateDrawing({ faded, tilt }: { faded: boolean; tilt: string }) {
  return (
    <span aria-hidden="true" className={clsx("block bg-white p-1.5 shadow-md max-md:hidden", tilt, faded && "opacity-60")}>
      <svg className="block h-auto w-full" viewBox="0 0 283 200">
        <path d="M0 0h283v200H0z" fill="var(--parchment)" />
        <path d="M7 7h269v186H7z" fill="none" stroke="var(--brass)" strokeWidth="3" />
        <path d="M14 14h255v172H14z" fill="none" stroke="var(--brass-light)" strokeWidth="1.500" />
        <path d="M80 86h123v5H80zM97 112h89v4H97z" fill="var(--brass-light)" />
        <path d="M66 98h151v7H66z" fill="var(--brass)" opacity="0.7" />
        <circle cx="141.500" cy="58" fill="none" r="13" stroke="var(--brass)" strokeWidth="3" />
        <path d="M84 158h44M155 158h44" stroke="var(--brass)" strokeWidth="1.500" />
        <path d="M236 154h22v22h-22z" fill="var(--brass-light)" />
      </svg>
    </span>
  );
}

function RowSkeleton() {
  return (
    <div className={rowGrid}>
      <Skeleton className="aspect-[1.414] w-full rounded-none max-md:hidden" />
      <div className="flex flex-col gap-3"><Skeleton className="h-3 w-2/5" /><Skeleton className="h-7 w-4/5" /><Skeleton className="h-3.5 w-3/5" /></div>
      <Skeleton className="h-5 w-32 rounded-full max-lg:hidden" />
      <Skeleton className="h-12 w-24 max-md:hidden" />
    </div>
  );
}
