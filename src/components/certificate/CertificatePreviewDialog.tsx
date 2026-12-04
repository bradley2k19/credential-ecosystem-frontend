"use client";

import { Download } from "lucide-react";
import { useEffect, useState } from "react";
import { CertificateExportFeedback, useCertificateExport } from "@/components/certificate/CertificateExport";
import { ScaledCertificate } from "@/components/certificate/ScaledCertificate";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Skeleton } from "@/components/ui/states";
import { getInstitutionCertificate, type InstitutionCertificateDetail } from "@/lib/api";
import { renderDataFromCertificate } from "@/lib/certificateDesign";
import { certificatePdfFileName } from "@/lib/certificatePdf";

/** A modal showing one of the institution's certificates with the shared renderer, plus its PDF download. */
export function CertificatePreviewDialog({ certificateId, onClose }: { certificateId: string; onClose: () => void }) {
  const [certificate, setCertificate] = useState<InstitutionCertificateDetail | null>(null);
  const [error, setError] = useState("");
  const { isExporting, result, failure, runExport } = useCertificateExport();

  useEffect(() => {
    let active = true;
    void getInstitutionCertificate(certificateId)
      .then((response) => { if (active) setCertificate(response); })
      .catch((requestError: unknown) => {
        if (active) setError(requestError instanceof Error ? requestError.message : "The certificate could not be loaded.");
      });
    return () => { active = false; };
  }, [certificateId]);

  const isRevoked = certificate?.status === "REVOKED";

  function handleDownload() {
    if (!certificate || isRevoked) return;
    void runExport({
      snapshot: certificate.renderSnapshot,
      data: renderDataFromCertificate(certificate),
      fileName: certificatePdfFileName(certificate.programName, certificate.certificateUid),
    });
  }

  return (
    <Dialog
      description={certificate && `${certificate.student.fullName} · ${certificate.certificateType} · ${certificate.programName}${certificate.templateName ? ` · Template: ${certificate.templateName}` : ""}`}
      footer={certificate && (
        <>
          {isRevoked && <p className="mr-auto self-center text-body-sm text-neutral-700" id="preview-revoked">This certificate has been revoked and cannot be downloaded.</p>}
          <Button aria-describedby={isRevoked ? "preview-revoked" : undefined} disabled={isRevoked} icon={<Download aria-hidden="true" className="size-[18px]" />} loading={isExporting} loadingText="Preparing PDF…" onClick={handleDownload} variant="primary">Download PDF</Button>
        </>
      )}
      isBusy={isExporting}
      onClose={onClose}
      size="xl"
      testId="certificate-preview"
      title="Certificate preview"
    >
      <div className="flex flex-col gap-4">
        {error && <Alert tone="danger">{error}</Alert>}
        {!certificate && !error && <div role="status"><span className="sr-only">Loading the certificate</span><Skeleton className="aspect-[1.414] w-full rounded-none" /></div>}
        {certificate && (
          <>
            <CertificateExportFeedback failure={failure} result={result} />
            <div className="bg-paper-2 p-3 md:p-5">
              <div className="bg-white p-2 shadow-md"><ScaledCertificate data={renderDataFromCertificate(certificate)} snapshot={certificate.renderSnapshot} /></div>
              {certificate.snapshotIsFallback && <p className="mt-3 text-center text-code text-neutral-600">This certificate was issued before custom templates.</p>}
            </div>
          </>
        )}
      </div>
    </Dialog>
  );
}
