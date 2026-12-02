import { clsx } from "clsx";
import { Archive, Ban, Check, CircleDashed, Clock, FileCheck, OctagonAlert, Search, Star, TriangleAlert, X, type LucideIcon } from "lucide-react";

type PillTone = "success" | "warning" | "danger" | "severe" | "brand" | "neutral";

const tones: Record<PillTone, string> = {
  success: "border-success-100 bg-success-50 text-success-700",
  warning: "border-warning-100 bg-warning-50 text-warning-700",
  danger: "border-danger-100 bg-danger-50 text-danger-700",
  /** Tampered only: solid, so it can never be mistaken for Revoked or Failed. */
  severe: "border-danger-900 bg-danger-900 text-white",
  brand: "border-brand-100 bg-brand-50 text-brand-700",
  neutral: "border-neutral-100 bg-neutral-50 text-neutral-700",
};

interface PillDefinition {
  label: string;
  tone: PillTone;
  icon: LucideIcon;
}

/**
 * Every status of the product, in one place. Each has a tone, an icon and a word: never colour alone.
 * "The check did not finish" is deliberately missing: it is not a verdict and has no pill anywhere.
 */
export const statusSets = {
  certificate: {
    active: { label: "Active", tone: "success", icon: Check },
    revoked: { label: "Revoked", tone: "danger", icon: Ban },
    /** Revoked because a corrected certificate takes its place. Shown next to "Revoked". */
    replaced: { label: "Replaced", tone: "brand", icon: FileCheck },
  },
  /** Institution, employer and administrator pages. */
  onChain: {
    confirmed: { label: "Confirmed", tone: "success", icon: Check },
    pending: { label: "Pending", tone: "warning", icon: Clock },
    failed: { label: "Failed", tone: "danger", icon: X },
    missing: { label: "Missing", tone: "neutral", icon: CircleDashed },
  },
  /** The same states in the words students see (ADDENDUM section 5). */
  publicRecord: {
    confirmed: { label: "On public record", tone: "success", icon: Check },
    pending: { label: "Being recorded", tone: "warning", icon: Clock },
    failed: { label: "Not on public record yet", tone: "danger", icon: X },
    missing: { label: "Not on public record yet", tone: "neutral", icon: CircleDashed },
  },
  verdict: {
    valid: { label: "Valid", tone: "success", icon: Check },
    revoked: { label: "Revoked", tone: "danger", icon: Ban },
    tampered: { label: "Tampered", tone: "severe", icon: OctagonAlert },
    "pending-chain": { label: "Pending-chain", tone: "warning", icon: Clock },
    not_found: { label: "Not found", tone: "neutral", icon: Search },
  },
  correction: {
    pending: { label: "Pending", tone: "warning", icon: Clock },
    rejected: { label: "Rejected", tone: "danger", icon: X },
    approved_awaiting_reissue: { label: "Approved, awaiting reissue", tone: "brand", icon: Clock },
    replacement_issued: { label: "Replacement issued", tone: "brand", icon: Check },
    completed: { label: "Completed", tone: "success", icon: Check },
  },
  institution: {
    verified: { label: "Verified", tone: "success", icon: Check },
    awaiting: { label: "Awaiting verification", tone: "warning", icon: Clock },
  },
  issuer: {
    approved: { label: "Approved", tone: "success", icon: Check },
    not_approved: { label: "Not approved", tone: "danger", icon: X },
    unknown: { label: "Unknown", tone: "neutral", icon: CircleDashed },
    no_wallet: { label: "No wallet", tone: "neutral", icon: CircleDashed },
  },
  template: {
    default: { label: "Default", tone: "brand", icon: Star },
    archived: { label: "Archived", tone: "neutral", icon: Archive },
  },
  staff: {
    active: { label: "Active", tone: "success", icon: Check },
    inactive: { label: "Inactive", tone: "neutral", icon: CircleDashed },
    temporary_password: { label: "Has not changed the temporary password yet", tone: "warning", icon: TriangleAlert },
  },
  /** Where the wallet card on the Overview stands as a whole. */
  setup: {
    ready: { label: "Ready to issue", tone: "success", icon: Check },
    waiting: { label: "Waiting for approval", tone: "warning", icon: Clock },
    action: { label: "Action needed", tone: "warning", icon: TriangleAlert },
  },
} as const satisfies Record<string, Record<string, PillDefinition>>;

type StatusSets = typeof statusSets;

/** `<StatusPill set="verdict" value="tampered" />`. `label` words the same status for one audience; its tone and icon stay. */
export function StatusPill<Set extends keyof StatusSets>({ set, value, label, className, ...data }: {
  set: Set;
  value: keyof StatusSets[Set];
  label?: string;
  className?: string;
  [data: `data-${string}`]: string;
}) {
  const { label: usualLabel, tone, icon: Icon } = (statusSets[set] as Record<PropertyKey, PillDefinition>)[value];
  return (
    <span className={clsx("inline-flex items-center gap-1.5 rounded-full border py-[3px] pr-2.5 pl-2 text-caption font-semibold whitespace-nowrap", tones[tone], className)} {...data}>
      <Icon aria-hidden="true" className={clsx("size-3 shrink-0", Icon === Star && "fill-current")} strokeWidth={2.5} />
      {label ?? usualLabel}
    </span>
  );
}
