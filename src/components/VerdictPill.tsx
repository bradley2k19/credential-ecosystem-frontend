import { StatusPill, type statusSets } from "@/components/ui/StatusPill";
import { verdictOf } from "@/lib/verification";

type Verdict = keyof typeof statusSets.verdict;

/** The words employers, students and the public read for a verdict. Institutions and the administrator read "Pending-chain". */
export const verdictLabels: Record<Verdict, string> = { valid: "Valid", revoked: "Revoked", tampered: "Tampered", "pending-chain": "Not yet confirmed", not_found: "Not found" };

/** A stored result ("PENDING_CHAIN") as a pill, in plain words. */
export function VerdictPill({ result }: { result: string }) {
  const verdict = verdictOf(result);
  return verdict ? <StatusPill label={verdictLabels[verdict]} set="verdict" value={verdict} /> : <span>{result}</span>;
}
