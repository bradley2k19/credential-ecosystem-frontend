import { ArrowRight, ExternalLink } from "lucide-react";
import type { ReactNode } from "react";
import { AttentionRow } from "@/components/ui/AttentionRow";
import { Button, buttonStyles } from "@/components/ui/Button";
import { ExplainPopover } from "@/components/ui/Popover";
import { shortenAddress } from "@/lib/wallet";

/**
 * Where an institution stands between having no wallet and being able to issue, most pressing first. Each state has one
 * way forward.
 */
export type WalletState =
  | "no_extension"
  | "not_connected"
  | "not_linked"
  | "waiting_approval"
  | "different_account"
  | "wrong_network"
  | "ready";

export interface WalletStatusProps {
  state: WalletState;
  institutionName: string;
  connectedAddress: string;
  linkedAddress: string;
  /** Whether the platform administrator has approved the linked wallet. */
  approved: boolean;
  /** The wallet's network is Polygon Amoy; null when it is not known (no connected wallet). */
  onCertificateNetwork: boolean | null;
  networkName: string;
  busy?: boolean;
  onConnect?: () => void;
  onLink?: () => void;
  onSwitchNetwork?: () => void;
  /** Messages under the row. */
  children?: ReactNode;
}

const EXPLORER_ADDRESS_URL = "https://amoy.polygonscan.com/address/";
const shortAddress = (address: string) => shortenAddress(address).replace("...", "…");

export function Address({ value }: { value: string }) {
  return <span className="font-mono text-[0.9em] whitespace-nowrap" title={value}>{shortAddress(value)}</span>;
}

const action = "rounded-none!";
const arrow = <ArrowRight aria-hidden="true" className="size-4" strokeWidth={2.5} />;

/** The wallet and issuing authority as one row of "what needs you": what is missing, and the one thing to do about it. */
export function WalletStatusRow({ row, state, connectedAddress, linkedAddress, institutionName, networkName, busy, onConnect, onLink, onSwitchNetwork, children }: WalletStatusProps & { row?: number }) {
  const steps: Record<WalletState, { tag: string; title: string; text: ReactNode; action?: ReactNode }> = {
    no_extension: {
      tag: "Install",
      title: "Install MetaMask to issue certificates.",
      text: "No wallet extension was found. It is a free browser extension. Reload this page once it is installed.",
      action: <a className={`${buttonStyles({ size: "lg", variant: "primary" })} ${action}`} href="https://metamask.io/download/" rel="noreferrer" target="_blank">Install MetaMask<ExternalLink aria-hidden="true" className="size-4" /><span className="sr-only"> (opens in a new tab)</span></a>,
    },
    not_connected: {
      tag: "Connect",
      title: "Your wallet is not connected.",
      text: "MetaMask is installed, but this site cannot see your account. It will ask which one to use. Connecting costs nothing and signs nothing.",
      action: <Button className={action} loading={busy} loadingText="Connecting…" onClick={onConnect} size="lg" variant="primary">Connect wallet{arrow}</Button>,
    },
    not_linked: {
      tag: "Link",
      title: "Link this wallet to your institution.",
      text: <>Certificates will be signed by <Address value={connectedAddress} />. To use another one, switch accounts in MetaMask first.</>,
      action: <Button className={action} loading={busy} loadingText="Linking wallet…" onClick={onLink} size="lg" variant="primary">Link this wallet{arrow}</Button>,
    },
    waiting_approval: {
      tag: "Wait",
      title: "Waiting for platform approval.",
      text: <>The platform administrator has to approve <Address value={linkedAddress} /> before {institutionName} can issue. There is nothing more for you to do here.</>,
    },
    different_account: {
      tag: "Switch",
      title: "MetaMask is using a different account.",
      text: <>Linked <Address value={linkedAddress} />, connected <Address value={connectedAddress} />. Open MetaMask and choose the account linked to your institution. This page updates by itself.</>,
    },
    wrong_network: {
      tag: "Switch",
      title: `Your wallet is on the wrong network.`,
      text: `You are on ${networkName}; certificates are recorded on Polygon Amoy. MetaMask will ask you to confirm. It costs nothing on this test network.`,
      action: <Button className={action} loading={busy} loadingText="Switching…" onClick={onSwitchNetwork} size="lg" variant="primary">Switch network{arrow}</Button>,
    },
    ready: {
      tag: "Ready",
      title: "You can issue certificates.",
      text: <>Each one is signed by <Address value={linkedAddress} /> on Polygon Amoy.</>,
      action: <a className="text-link rounded-sm text-[15px]/[22px] font-semibold" href={`${EXPLORER_ADDRESS_URL}${linkedAddress}`} rel="noreferrer" target="_blank">View on the block explorer<span className="sr-only"> (opens in a new tab)</span></a>,
    },
  };
  const step = steps[state];
  return (
    <AttentionRow action={step.action} data-wallet-state={state} row={row} tag={step.tag} title={step.title} tone={state === "ready" ? "good" : "warning"}>
      {step.text}
      {children}
    </AttentionRow>
  );
}

/** One line of the set-up list: what, and how it stands. */
function SetupLine({ label, problem = false, children }: { label: string; problem?: boolean; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-4 border-t border-neutral-100 py-2.5 text-[15px]/[22px]">
      <dt className="text-neutral-600">{label}</dt>
      <dd className={problem ? "text-right font-semibold text-warning-700" : "text-right font-semibold"}>{children}</dd>
    </div>
  );
}

/** Everything issuing depends on, as a specification. The way forward is in the list of what needs attention. */
export function IssuingSetup({ linkedAddress, approved, onCertificateNetwork, networkName, children }: Pick<WalletStatusProps, "linkedAddress" | "approved" | "onCertificateNetwork" | "networkName" | "children">) {
  return (
    <section aria-labelledby="setup-title" className="self-start border-[1.5px] border-charcoal bg-white p-5 md:p-[22px]">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="mono-label text-brass-dark" id="setup-title">Your issuing set-up</h2>
        <span className="text-body-sm"><WalletExplanation /></span>
      </div>
      <dl>
        <SetupLine label="Wallet" problem={!linkedAddress}>{linkedAddress ? <Address value={linkedAddress} /> : "Not linked"}</SetupLine>
        <SetupLine label="Network" problem={onCertificateNetwork === false}>{onCertificateNetwork === false ? `${networkName} → Polygon Amoy` : "Polygon Amoy"}</SetupLine>
        <SetupLine label="Issuer status" problem={!approved}>{approved ? "Approved" : linkedAddress ? "Waiting for approval" : "Not approved yet"}</SetupLine>
      </dl>
      {children}
    </section>
  );
}

function WalletExplanation() {
  return (
    <ExplainPopover title="Wallet" trigger="What is a wallet?">
      <p>A browser extension (MetaMask) that holds your institution’s private signing key. Only you can approve what it signs.</p>
      <p className="mt-2">Each certificate is recorded on a public blockchain, Polygon Amoy. The network asks a small fee for it; on this test network the fee is paid with free test money.</p>
    </ExplainPopover>
  );
}
