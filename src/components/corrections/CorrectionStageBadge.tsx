import { StatusPill } from "@/components/ui/StatusPill";
import type { CorrectionStage } from "@/lib/api";

const labels: Record<CorrectionStage, { student: string; institution: string }> = {
  pending: { student: "Waiting for the institution", institution: "Waiting for a decision" },
  rejected: { student: "Rejected", institution: "Rejected" },
  approved_awaiting_reissue: { student: "Approved, being reissued", institution: "Approved, reissue needed" },
  replacement_issued: { student: "Corrected certificate issued", institution: "Replacement issued, revoke the original" },
  completed: { student: "Completed", institution: "Completed" },
};

/** A correction request's stage, worded for the student or for the institution: who has to do something now. */
export function CorrectionStageBadge({ stage, audience }: { stage: CorrectionStage; audience: "student" | "institution" }) {
  return <StatusPill data-stage={stage} label={labels[stage][audience]} set="correction" value={stage} />;
}
