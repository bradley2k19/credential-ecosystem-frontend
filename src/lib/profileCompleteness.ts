import type { InstitutionProfileDetails } from "@/lib/api";

export interface CompletenessItem {
  label: string;
  done: boolean;
  /** Where to do it, and what to do. */
  href: string;
  action: string;
}

/** What makes an institution's profile complete. A nudge, not a gate: nothing is blocked while one is open. */
export function profileCompleteness(profile: InstitutionProfileDetails): CompletenessItem[] {
  return [
    { label: "Logo uploaded", done: Boolean(profile.logoUrl), href: "/institution/profile#branding", action: "Upload a logo" },
    { label: "At least one signatory", done: profile.signatoryCount > 0, href: "/institution/profile#signatories", action: "Add a signatory" },
    { label: "Contact details filled", done: Boolean(profile.address && profile.contactEmail), href: "/institution/profile#details", action: "Add address and contact email" },
    { label: "Wallet linked", done: Boolean(profile.walletAddress), href: "/institution/dashboard", action: "Link a wallet on the Overview page" },
    { label: "Institution verified", done: profile.isVerified, href: "/institution/dashboard", action: "Awaiting verification by the platform administrator" },
  ];
}
