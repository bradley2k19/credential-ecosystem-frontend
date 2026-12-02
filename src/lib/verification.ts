const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Whether a value is shaped like a certificate ID (the same check the server makes). */
export function isCertificateUid(value: string) {
  return uuidPattern.test(value);
}

/**
 * An entered ID as the server stores it. IDs are lower case and looked up exactly, so one typed in capitals from paper
 * would otherwise be answered "not found".
 */
export function normaliseCertificateUid(uid: string) {
  return uid.trim().toLowerCase();
}

/** The public result page of an entered ID, and of a scanned one: that check is recorded as a QR scan. */
export const resultPath = (uid: string) => `/verify/${encodeURIComponent(normaliseCertificateUid(uid))}`;
export const scannedResultPath = (uid: string) => `${resultPath(uid)}?m=qr`;

/** Returns an error message for a certificate ID that can't be valid, or "" when it looks right. */
export function validateCertificateUid(uid: string) {
  if (!uid) return "Enter a certificate ID to verify.";
  if (!uuidPattern.test(uid)) return "That doesn't look like a certificate ID. IDs look like 3f2b8c1e-5a6d-4e7f-9a0b-1c2d3e4f5a6b.";
  return "";
}

const verdicts = { VALID: "valid", REVOKED: "revoked", TAMPERED: "tampered", PENDING_CHAIN: "pending-chain", NOT_FOUND: "not_found" } as const;

/** The verdict of a stored result ("PENDING_CHAIN"), by the name that StatusPill and the results use. */
export function verdictOf(result: string) {
  return Object.hasOwn(verdicts, result) ? verdicts[result as keyof typeof verdicts] : null;
}

// Badge wording and colours for stored verification results; the colours match the full result display.
export const verificationResultLabels: Record<string, string> = {
  VALID: "Valid",
  REVOKED: "Revoked",
  NOT_FOUND: "Not found",
  TAMPERED: "Tampered",
  PENDING_CHAIN: "Pending chain",
};

export const verificationResultClasses: Record<string, string> = {
  VALID: "bg-emerald-100 text-emerald-800",
  REVOKED: "bg-amber-100 text-amber-900",
  NOT_FOUND: "bg-slate-100 text-slate-700",
  TAMPERED: "bg-red-100 text-red-900",
  PENDING_CHAIN: "bg-sky-100 text-sky-900",
};

// Used by pages that are not migrated yet; new code imports from @/lib/format.
export { formatDateShort as formatCertificateDate, formatMomentShort as formatDateTime } from "@/lib/format";
