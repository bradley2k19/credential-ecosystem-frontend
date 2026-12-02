"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states";
import { getInstitutionCorrectionRequests, type InstitutionCorrectionRequest } from "@/lib/api";
import { formatDayShort } from "@/lib/format";
import { pendingCorrections } from "@/lib/liveCounts";

const SHOWN = 3;

/** The overview card: how many correction requests are waiting for a decision, and the newest of them. */
export function PendingCorrectionsCard() {
  const pending = pendingCorrections.useCount();
  const [requests, setRequests] = useState<InstitutionCorrectionRequest[] | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  // Read again when the live count changes: a request arrived or was decided.
  useEffect(() => {
    let active = true;
    void getInstitutionCorrectionRequests({ status: "pending", limit: SHOWN })
      .then((response) => { if (active) { setRequests(response.correctionRequests); setError(""); } })
      .catch((loadError: unknown) => { if (active) setError(loadError instanceof Error ? loadError.message : "The requests could not be loaded."); });
    return () => { active = false; };
  }, [pending, attempt]);

  return (
    <Card aria-labelledby="corrections-title" className="flex flex-col" data-pending-corrections-card="">
      <CardHeader
        aside={<Link className="text-link rounded-sm font-semibold" href="/institution/corrections">{pending > 0 ? `View all ${pending}` : "View all"}</Link>}
        description={pending > 0 ? `${pending} request${pending === 1 ? " is" : "s are"} waiting for your decision.` : undefined}
        id="corrections-title"
        title="Pending corrections"
      />
      {error ? (
        <ErrorState className="m-4 mt-0" onRetry={() => setAttempt(attempt + 1)} title="We could not load the requests">{error}</ErrorState>
      ) : requests === null ? (
        <div className="flex flex-col gap-6 px-6 py-4 max-md:px-4" role="status">
          <span className="sr-only">Loading correction requests</span>
          {[0, 1, 2].map((row) => <div className="flex flex-col gap-2" key={row}><Skeleton className="h-3.5 w-1/2" /><Skeleton className="h-3 w-2/3" /></div>)}
        </div>
      ) : requests.length === 0 ? (
        <EmptyState drawing="inbox" title="No corrections waiting">When a student asks for a correction it will appear here, and you will get a notification.</EmptyState>
      ) : (
        <ul className="px-6 pb-3 max-md:px-4">
          {requests.map((request) => (
            <li className="border-t border-neutral-50 text-body-sm" key={request.id}>
              <Link className="-mx-2 flex justify-between gap-3 rounded-md px-2 py-3 hover:bg-neutral-25" href={`/institution/corrections?request=${encodeURIComponent(request.id)}`}>
                <span className="min-w-0 wrap-anywhere">
                  <span className="block font-semibold">{request.student.fullName}</span>
                  <span className="text-neutral-600">{request.certificate.certificateType} · {request.certificate.programName}</span>
                </span>
                <span className="whitespace-nowrap text-neutral-600">{formatDayShort(request.requestedAt)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
