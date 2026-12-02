"use client";

import Link from "next/link";
import { useState } from "react";
import { CorrectionRequestDialog } from "@/components/corrections/CorrectionRequestDialog";
import { CorrectionStageBadge } from "@/components/corrections/CorrectionStageBadge";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import type { CorrectionRequest, StudentCertificate } from "@/lib/api";
import { formatDayShort } from "@/lib/format";

/**
 * The correction part of a student's certificate page: the latest correction request for this certificate with
 * its stage, or (for an active certificate) a button to ask the institution for a correction.
 */
export function CertificateCorrectionSection({ certificate, latest, loadError, onCreated }: {
  certificate: StudentCertificate;
  /** The latest request for this certificate, if there is one. */
  latest: CorrectionRequest | null;
  loadError: string;
  onCreated: (request: CorrectionRequest) => void;
}) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const isActive = certificate.status === "ACTIVE";
  const canRequest = isActive && (!latest || latest.stage === "rejected");
  if (!latest && !isActive && !loadError) return null;

  return (
    <Card data-correction-section="">
      <CardHeader title={latest ? "Correction" : "Something wrong?"} />
      <div className="flex flex-col items-start gap-3 px-6 pb-5 text-body-sm text-neutral-700 max-md:px-4">
        {loadError && <Alert className="w-full" tone="danger">{loadError}</Alert>}
        {latest ? (
          <div className="flex flex-col items-start gap-2" data-correction-status={latest.stage}>
            <CorrectionStageBadge audience="student" stage={latest.stage} />
            <p>You asked for a correction on {formatDayShort(latest.requestedAt)}.</p>
            {latest.resolutionNote && <p className="wrap-anywhere"><span className="font-semibold text-neutral-900">Note from the institution: </span>{latest.resolutionNote}</p>}
            <Link className="text-link rounded-sm font-semibold" href={`/student/corrections?request=${encodeURIComponent(latest.id)}`}>View the request</Link>
          </div>
        ) : (
          <p>{certificate.institutionName} can correct it by issuing a corrected certificate.</p>
        )}
        {canRequest && <Button onClick={() => setIsDialogOpen(true)}>{latest ? "Request another correction" : "Request a correction"}</Button>}
      </div>
      {isDialogOpen && <CorrectionRequestDialog certificates={[certificate]} onClose={() => setIsDialogOpen(false)} onCreated={(request) => { onCreated(request); setIsDialogOpen(false); }} />}
    </Card>
  );
}
