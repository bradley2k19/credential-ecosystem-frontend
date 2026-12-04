"use client";

import { Ban, ExternalLink } from "lucide-react";
import type { ReactNode } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog, Dialog } from "@/components/ui/Dialog";
import { Field } from "@/components/ui/Field";
import { Stepper, type Step } from "@/components/ui/Stepper";
import { Textarea } from "@/components/ui/Textarea";
import type { BlockchainTxType, CertificateRecord } from "@/lib/api";
import { formatDate, shortenMiddle } from "@/lib/format";
import { EXPLORER_TX_URL, type OnChainPhase } from "@/lib/onChain";

/** Where an issue, a revocation or a retry stands. "stopped": revoked, but its issue was never recorded on the blockchain. */
export type ProgressPhase = "saving" | OnChainPhase | "confirmed" | "failed" | "cancelled" | "timed-out" | "stopped";

const busyPhases: ProgressPhase[] = ["saving", "wallet-check", "wallet", "recording", "confirming"];
export const isBusyPhase = (phase: string) => (busyPhases as string[]).includes(phase);

const words = {
  ISSUE: {
    busy: "Issuing the certificate", done: "Certificate issued", incomplete: "Not recorded yet",
    saving: "Saving the certificate", saved: "Certificate saved",
  },
  REVOKE: {
    busy: "Revoking the certificate", done: "Certificate revoked", incomplete: "Revoked, but not recorded yet",
    saving: "Revoking the certificate", saved: "Revoked for everyone who checks it",
  },
};

/** The four steps. Everything before the one it stands at is done. */
function stepsOf(txType: BlockchainTxType, phase: ProgressPhase, saved: boolean, transactionHash: string): Step[] {
  const stopped = phase === "failed" || phase === "cancelled" || phase === "stopped";
  const at = phase === "confirmed" ? 4 : !saved ? 0 : phase === "recording" || phase === "confirming" || phase === "timed-out" || (phase === "failed" && transactionHash) ? 2 : 1;
  const state = (index: number): Step["state"] => index < at ? "done" : index > at ? "todo" : stopped ? "failed" : "current";
  return [
    { id: "saved", title: saved ? words[txType].saved : words[txType].saving, state: state(0) },
    {
      id: "wallet",
      title: phase === "cancelled" ? "You cancelled in MetaMask" : phase === "stopped" ? "Nothing to approve yet" : at > 1 ? "Approved in MetaMask" : "Approve in MetaMask",
      detail: phase === "cancelled" ? "Nothing was recorded publicly and no fee was taken."
        : phase === "wallet" ? "Check the MetaMask window and press Confirm. No window? Click the fox icon in your browser’s toolbar."
        : phase === "wallet-check" ? "Checking which account is connected." : undefined,
      state: state(1),
    },
    {
      id: "network",
      title: at > 2 ? "Confirmed by the network" : phase === "failed" && at === 2 ? "The transaction did not go through" : "Waiting for the network",
      detail: phase === "timed-out" ? "Still waiting after several checks. “Check status” in the list looks again." : phase === "confirming" || phase === "recording" ? "This usually takes less than a minute." : undefined,
      state: state(2),
    },
    {
      id: "recorded",
      title: txType === "ISSUE" ? "Recorded on the public blockchain" : "Revocation recorded on the public blockchain",
      detail: transactionHash && (
        <a className="text-link rounded-sm font-semibold" href={`${EXPLORER_TX_URL}${transactionHash}`} rel="noreferrer" target="_blank">
          Transaction <span className="font-mono" title={transactionHash}>{shortenMiddle(transactionHash, 6, 4)}</span> <ExternalLink aria-hidden="true" className="inline size-3.5 align-[-2px]" /><span className="sr-only"> (opens in a new tab)</span>
        </a>
      ),
      state: state(3),
    },
  ];
}

/**
 * Issuing, revoking and retrying, step by step: saved, approved in the wallet, confirmed by the network, recorded. Closing it
 * while something is running only hides it. After a failure the certificate still exists, and the way on is to retry.
 */
export function OnChainProgressDialog({ txType, subject, phase, saved, message, error, transactionHash, extra, onClose, onRetry, onView, closeLabel = "Close" }: {
  txType: BlockchainTxType;
  /** "Bachelor of Science (Honours) for Aisha Ramdin" */
  subject: string;
  phase: ProgressPhase;
  saved: boolean;
  message: string;
  error: string;
  transactionHash: string;
  extra?: ReactNode;
  onClose: () => void;
  onRetry?: () => void;
  onView?: () => void;
  closeLabel?: string;
}) {
  const busy = isBusyPhase(phase);
  const confirmed = phase === "confirmed";
  return (
    <Dialog
      description={confirmed && txType === "ISSUE" ? `${subject} is on the public record.` : `${subject}.`}
      footer={busy ? (
        <Button onClick={onClose}>Close and finish later</Button>
      ) : confirmed ? (
        <>
          {onView && <Button onClick={onView}>View certificate</Button>}
          <Button onClick={onClose} variant="primary">{closeLabel}</Button>
        </>
      ) : (
        <>
          <Button onClick={onClose}>{onRetry ? "Retry later" : "Close"}</Button>
          {onRetry && <Button onClick={onRetry} variant="primary">Retry on-chain step</Button>}
        </>
      )}
      onClose={onClose}
      size="sm"
      testId="on-chain-progress"
      title={busy ? words[txType].busy : confirmed ? words[txType].done : phase === "timed-out" ? "Still waiting for the network" : words[txType].incomplete}
    >
      <div className="flex flex-col gap-4">
        <Stepper label="Progress" steps={stepsOf(txType, phase, saved, transactionHash)} />
        {message && <p className="sr-only" role="status">{message}</p>}
        {error && <Alert live="alert" tone={phase === "timed-out" ? "warning" : "danger"}>{error}{extra}</Alert>}
        {confirmed && txType === "ISSUE" && <p className="text-body-sm text-neutral-700">The student gets a notification and can download it now.</p>}
      </div>
    </Dialog>
  );
}

/** The question before a revocation, with its required reason. */
export function RevokeDialog({ certificate, reason, reasonError, onReasonChange, onConfirm, onClose }: {
  certificate: CertificateRecord;
  reason: string;
  reasonError: string;
  onReasonChange: (reason: string) => void;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <ConfirmDialog
      cancelLabel="Keep certificate"
      confirmLabel="Revoke certificate"
      description={`${certificate.certificateType} for ${certificate.student.fullName}, issued ${formatDate(certificate.issueDate)}.`}
      icon={<Ban />}
      onClose={onClose}
      onConfirm={onConfirm}
      testId="revoke-dialog"
      title="Revoke this certificate?"
      willHappen="anyone who verifies it sees “Revoked” and your reason, straight away. MetaMask then asks you to approve the public record of the revocation."
      willNotHappen="it is not deleted. Revoking is permanent and cannot be undone."
    >
      <Field error={reasonError && <span role="alert">{reasonError}</span>} hint="Required. Shown to everyone who checks the certificate." id={`revoke-reason-${certificate.id}`} label="Reason for revocation">
        {(control) => <Textarea {...control} onChange={(event) => onReasonChange(event.target.value)} value={reason} />}
      </Field>
    </ConfirmDialog>
  );
}
