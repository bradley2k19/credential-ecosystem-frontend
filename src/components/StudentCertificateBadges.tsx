import { StatusPill } from "@/components/ui/StatusPill";
import type { StudentCertificate } from "@/lib/api";

/** Where a certificate stands on the blockchain. Students read it as "On public record", "Being recorded"... */
export function publicRecordState({ onChain }: Pick<StudentCertificate, "onChain">) {
  const status = onChain?.issue?.status;
  return status === "CONFIRMED" ? "confirmed" : status === "PENDING" ? "pending" : status === "FAILED" ? "failed" : "missing";
}

/** A student's certificate in pills: active and its public record, or revoked and whether a corrected one replaces it. */
export function StudentCertificatePills({ certificate, replaced = false }: { certificate: StudentCertificate; replaced?: boolean }) {
  if (certificate.status === "REVOKED") {
    return (
      <>
        <StatusPill set="certificate" value="revoked" />
        {replaced && <StatusPill set="certificate" value="replaced" />}
      </>
    );
  }
  return (
    <>
      <StatusPill set="certificate" value="active" />
      <StatusPill set="publicRecord" value={publicRecordState(certificate)} />
    </>
  );
}

/** What an unfinished public record means for the student, and what to do about it. Nothing once it is recorded. */
export function publicRecordNote(certificate: StudentCertificate) {
  const state = publicRecordState(certificate);
  if (certificate.status === "REVOKED" || state === "confirmed") return "";
  return state === "pending"
    ? "Usually takes a few minutes. Until then, checks show “Not yet confirmed”."
    : `Until it is, checks show “Not yet confirmed”. ${certificate.institutionName} has to record it: ask them if it takes more than a day.`;
}
