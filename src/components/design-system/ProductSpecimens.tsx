"use client";

import { Bell, FileCheck, LayoutDashboard, PenLine, UsersRound } from "lucide-react";
import { Specimen } from "@/components/design-system/Foundations";
import { Logo } from "@/components/ui/Logo";
import { IdentityCard, SidebarNav, type ShellIdentity, type ShellNavItem } from "@/components/ui/SidebarNav";
import { AttentionRowSkeleton } from "@/components/ui/AttentionRow";
import { IssuingSetup, WalletStatusRow, type WalletState } from "@/components/WalletStatusCard";
import { VerificationRequestError, VerificationResult } from "@/components/VerificationResult";
import type { CertificateVerificationResult, VerificationRender } from "@/lib/api";
import type { RenderSnapshot } from "@/lib/certificateDesign";

const LINKED = "0x8a4f2B9C61D0e7a35F18B4C2D90E61A7C3d4e21B";
const OTHER = "0x31C05aeB1c8bd4B8a6BC2E3a7a7FC1c49A0F9A07";

const walletStates: { state: WalletState; connected: string; linked: string; approved: boolean; onNetwork: boolean | null }[] = [
  { state: "no_extension", connected: "", linked: "", approved: false, onNetwork: null },
  { state: "not_connected", connected: "", linked: LINKED, approved: true, onNetwork: null },
  { state: "not_linked", connected: LINKED, linked: "", approved: false, onNetwork: true },
  { state: "waiting_approval", connected: LINKED, linked: LINKED, approved: false, onNetwork: true },
  { state: "different_account", connected: OTHER, linked: LINKED, approved: true, onNetwork: true },
  { state: "wrong_network", connected: LINKED, linked: LINKED, approved: true, onNetwork: false },
  { state: "ready", connected: LINKED, linked: LINKED, approved: true, onNetwork: true },
];

export function WalletSpecimens() {
  return (
    <Specimen id="wallet" note="Seven states, each one row with one way forward, a skeleton, and the set-up list. Plain words in titles: “public record”, not “on-chain mint”." title="Wallet and issuing authority">
      <ol className="border-b border-line">
        {walletStates.map((item) => (
          <WalletStatusRow approved={item.approved} connectedAddress={item.connected} institutionName="Example University" key={item.state} linkedAddress={item.linked} networkName="Ethereum" onCertificateNetwork={item.onNetwork} state={item.state} />
        ))}
        <AttentionRowSkeleton />
      </ol>
      <div className="mt-6 max-w-md"><IssuingSetup approved linkedAddress={LINKED} networkName="Ethereum" onCertificateNetwork={false} /></div>
    </Specimen>
  );
}

const navigation: ShellNavItem[] = [
  { label: "Overview", href: "#navigation", icon: LayoutDashboard },
  { group: "Issue", label: "Certificates", href: "#certificates", icon: FileCheck },
  { group: "Issue", label: "Corrections", href: "#corrections", icon: PenLine, badge: 3, badgeLabel: "waiting", badgeTone: "warning" },
  { group: "People", label: "Students", href: "#students", icon: UsersRound },
  { group: "Settings", label: "Notifications", href: "#notifications", icon: Bell, badge: 2, badgeLabel: "unread" },
];
const identities: ShellIdentity[] = [
  { tag: "Issuing as", name: "Example University", detail: "Verified institution", detailTone: "success" },
  { tag: "Issuing as", name: "Northern College of Arts", detail: "Awaiting verification" },
  { tag: "Platform", name: "Administrator", detail: "Testamur" },
];

export function NavigationSpecimen() {
  return (
    <Specimen id="navigation" note="Charcoal in all three forms: the sidebar, the 64 px rail and the phone drawer. The top bar stays white. Brass marks only the current page and the focus ring. Put “bg-sidebar on-charcoal” on the container: it also makes every focus ring inside brass, because the dark one cannot be seen on charcoal." title="Navigation sidebar">
      <div className="flex flex-wrap items-start gap-6">
        <div className="flex w-(--sidebar-width) flex-col gap-2 rounded-lg bg-sidebar px-3 py-4 on-charcoal"><Logo className="mb-2 ml-2 h-[22px] w-auto self-start" tone="reversed" /><IdentityCard identity={identities[0]} /><SidebarNav items={navigation} label="Sample sidebar" mode="expanded" pathname="#navigation" /></div>
        <div className="flex w-(--rail-width) flex-col items-center gap-2 rounded-lg bg-sidebar px-2 py-3 on-charcoal"><Logo className="size-8" tone="reversed" variant="mark" /><SidebarNav items={navigation} label="Sample rail" mode="rail" pathname="#navigation" /></div>
        <div className="w-[300px] max-w-full rounded-lg bg-sidebar p-3 on-charcoal"><SidebarNav items={navigation} label="Sample phone menu" mode="touch" pathname="#navigation" /></div>
        <div className="flex w-(--sidebar-width) flex-col gap-3 rounded-lg bg-sidebar p-3 on-charcoal">{identities.map((identity) => <IdentityCard identity={identity} key={identity.name} />)}</div>
      </div>
    </Specimen>
  );
}

const UID = "7f3a2c91-4b0e-4d6a-a8e5-91c2d3e4f5a6";
const certificate = {
  certificateUid: UID,
  studentName: "Maria-Fernanda Albuquerque Santos-Villareal de la Cruz",
  studentNumber: "EU-2022-0931",
  certificateType: "Bachelor of Science (Honours)",
  programName: "Software Engineering",
  classification: "First Class Honours",
  issueDate: "2026-07-14T00:00:00.000Z",
  institutionName: "Example University",
};
const render: VerificationRender = {
  snapshot: {
    snapshotVersion: 1,
    template: { id: null, name: "Classic (built-in)" },
    design: {},
    institution: { name: "Example University", brandColor: "#7A1F3D", logoAssetId: null, sealAssetId: null },
    signatories: [{ name: "Dr Anjali Beeharry", title: "Registrar", signatureAssetId: null }],
  } as unknown as RenderSnapshot,
  snapshotIsFallback: false,
  data: { ...certificate, graduationDate: "2026-06-30T00:00:00.000Z" },
};

const outcomes: { name: string; result: CertificateVerificationResult }[] = [
  { name: "Valid", result: { result: "valid", certificate, render } },
  { name: "Revoked, confirmed on the blockchain", result: { result: "revoked", certificate, render, revokedReason: "Issued with the wrong programme name.", revocation: { onChain: true, statusMismatch: false } } },
  { name: "Revoked, the records disagree (no reason given)", result: { result: "revoked", certificate, revokedReason: null, revocation: { onChain: true, statusMismatch: true } } },
  { name: "Tampered: no details and no drawing, ever", result: { result: "tampered", certificateUid: UID } },
  { name: "Pending-chain: details without classification, no drawing", result: { result: "pending-chain", certificate: { ...certificate, classification: undefined } } },
  { name: "Not found", result: { result: "not_found" } },
];

export function VerificationSpecimens() {
  return (
    <Specimen id="verdicts" note="Safety critical. Five verdicts that differ in colour, lightness, icon and layout, and two states that are not verdicts and must never look like one (dashed, outlined, centred, no band). Nothing on a result page may compete with the verdict." title="Verification result">
      <div className="flex flex-col gap-10">
        {outcomes.map(({ name, result }) => (
          <div className="flex flex-col gap-3" key={name}>
            <p className="eyebrow">{name}</p>
            <VerificationResult checkedUid={UID} heading="h3" result={result} />
          </div>
        ))}
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="flex flex-col gap-3"><p className="eyebrow">Not a verdict: could not complete</p><VerificationRequestError checkedUid={UID} heading="h3" message="Certificate verification is temporarily unavailable" onRetry={() => undefined} /></div>
          <div className="flex flex-col gap-3"><p className="eyebrow">Not a verdict: rate limited</p><VerificationRequestError checkedUid={UID} heading="h3" message="Too many requests." onRetry={() => undefined} rateLimited retryAfterSeconds={240} /></div>
        </div>
      </div>
    </Specimen>
  );
}
