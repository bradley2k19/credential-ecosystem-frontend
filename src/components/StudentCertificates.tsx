"use client";

import { clsx } from "clsx";
import Link from "next/link";
import { useEffect, useState } from "react";
import { publicRecordNote, StudentCertificatePills } from "@/components/StudentCertificateBadges";
import { PageHeader } from "@/components/ui/Card";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states";
import { getStudentCertificates, getStudentCorrectionRequests, type StudentCertificate } from "@/lib/api";
import { formatDateShort } from "@/lib/format";

const cardClass = "flex flex-col overflow-hidden rounded-lg border border-neutral-100 bg-white";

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

  return (
    <div className="flex flex-col gap-6">
      <PageHeader description="Open a certificate to download it, share it or ask for a correction." title="My certificates" />
      {error ? (
        <ErrorState onRetry={retry} title="Your certificates could not be loaded">{error}</ErrorState>
      ) : certificates?.length === 0 ? (
        <div className={cardClass}>
          <EmptyState drawing="certificate" title="No certificates yet">When your institution issues you one, it appears here and you get a notification.</EmptyState>
        </div>
      ) : (
        <>
          <ul aria-busy={!certificates || undefined} className="grid gap-4 md:grid-cols-[repeat(auto-fill,minmax(290px,1fr))] md:gap-5">
            {certificates ? certificates.map((certificate) => (
              <li className="flex" key={certificate.id}><CertificateCard certificate={certificate} replaced={replaced.has(certificate.id)} /></li>
            )) : [0, 1, 2].map((index) => <li key={index}><CardSkeleton /></li>)}
          </ul>
          {!certificates && <p className="sr-only" role="status">Loading your certificates</p>}
          {certificates && <p className="max-w-3xl text-body-sm text-neutral-600"><strong className="font-semibold text-neutral-900">On public record</strong> means that anyone can check the certificate against its public fingerprint.</p>}
        </>
      )}
    </div>
  );
}

function CertificateCard({ certificate, replaced }: { certificate: StudentCertificate; replaced: boolean }) {
  const revoked = certificate.status === "REVOKED";
  const note = publicRecordNote(certificate);
  return (
    <Link className={clsx(cardClass, "w-full transition-colors duration-(--duration-fast) hover:border-brand-300", revoked && "text-neutral-600 max-md:bg-neutral-25")} href={`/student/certificates/${certificate.id}`}>
      <CertificateDrawing faded={revoked} />
      <span className="flex flex-1 flex-col gap-2 p-4 md:px-[18px]">
        <span className="text-code text-neutral-600">{certificate.institutionName}</span>
        <span className="font-serif text-[20px]/[26px] font-semibold wrap-anywhere">{certificate.certificateType}</span>
        <span className="text-[15px]/[22px] wrap-anywhere text-neutral-700">{certificate.programName} · issued {formatDateShort(certificate.issueDate)}</span>
        <span className="mt-1 flex flex-wrap gap-1.5"><StudentCertificatePills certificate={certificate} replaced={replaced} /></span>
        {note && <span className="text-code text-warning-700">{note}</span>}
        {replaced && revoked && <span className="text-code text-neutral-600">A corrected certificate replaces it.</span>}
      </span>
    </Link>
  );
}

/** A sign for "certificate", the same for every one: the real drawing is on the certificate's own page. Not on phones. */
function CertificateDrawing({ faded }: { faded: boolean }) {
  return (
    <span aria-hidden="true" className="block bg-neutral-100 p-3 max-md:hidden">
      <svg className={clsx("block h-auto w-full", faded && "opacity-50")} viewBox="0 0 283 200">
        <path d="M0 0h283v200H0z" fill="var(--parchment)" />
        <path d="M7 7h269v186H7z" fill="none" stroke="var(--brass)" strokeWidth="2" />
        <path d="M12 12h259v176H12z" fill="none" stroke="var(--brass-light)" />
        <path d="M80 86h123v5H80zM97 112h89v4H97z" fill="var(--brass-light)" />
        <path d="M66 98h151v7H66z" fill="var(--brass)" opacity="0.7" />
        <circle cx="141.500" cy="58" fill="none" r="13" stroke="var(--brass)" strokeWidth="2" />
        <path d="M84 158h44M155 158h44" stroke="var(--brass)" />
        <path d="M236 154h22v22h-22z" fill="var(--brass-light)" />
      </svg>
    </span>
  );
}

function CardSkeleton() {
  return (
    <div className={cardClass}>
      <Skeleton className="aspect-[1.3] w-full rounded-none max-md:hidden" />
      <div className="flex flex-col gap-3 p-4"><Skeleton className="h-3 w-2/5" /><Skeleton className="h-5 w-4/5" /><Skeleton className="h-3 w-3/5" /><Skeleton className="mt-1 h-5 w-1/2 rounded-full" /></div>
    </div>
  );
}
