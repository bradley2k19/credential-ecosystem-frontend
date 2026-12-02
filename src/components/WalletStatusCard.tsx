import { clsx } from "clsx";
import { Check, ExternalLink } from "lucide-react";
import { useId, type ReactNode } from "react";
import { Button, buttonStyles } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { ExplainPopover } from "@/components/ui/Popover";
import { Skeleton } from "@/components/ui/states";
import { StatusPill } from "@/components/ui/StatusPill";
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

interface WalletStatusProps {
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
  /** Messages under the card's steps. */
  children?: ReactNode;
}

const EXPLORER_ADDRESS_URL = "https://amoy.polygonscan.com/address/";

const shortAddress = (address: string) => shortenAddress(address).replace("...", "…");

function Address({ value }: { value: string }) {
  return <span className="font-mono text-code whitespace-nowrap" title={value}>{shortAddress(value)}</span>;
}

/** The wallet and issuing authority card: every step with its state, and the next thing to do on the right. */
export function WalletStatusCard(props: WalletStatusProps) {
  const { state, institutionName, connectedAddress, linkedAddress, approved, onCertificateNetwork, networkName, children } = props;
  const titleId = useId();
  const pill = state === "ready" ? "ready" : state === "waiting_approval" ? "waiting" : "action";

  return (
    <Card aria-labelledby={titleId} className="overflow-hidden" data-wallet-state={state}>
      <CardHeader
        aside={<StatusPill set="setup" value={pill} />}
        description={<>Your wallet signs the public record of each certificate. <WalletExplanation /></>}
        divider
        id={titleId}
        title="Wallet and issuing authority"
      />
      <div className="flex flex-col lg:flex-row">
        <div className="min-w-0 flex-[1.15] px-6 py-2 max-md:px-4">
          <ol className="divide-y divide-neutral-50">
            <StepRow state={state === "no_extension" || state === "not_connected" ? "todo" : "done"}>
              {state === "no_extension" ? <><strong className="font-semibold">No wallet extension found.</strong> You need MetaMask in this browser to issue certificates.</>
                : state === "not_connected" ? <><strong className="font-semibold">Wallet not connected.</strong> MetaMask is installed, but this site cannot see your account.</>
                : "MetaMask installed and connected"}
            </StepRow>
            <StepRow aside={linkedAddress && state !== "different_account" ? <Address value={linkedAddress} /> : undefined} state={!linkedAddress ? "todo" : state === "different_account" ? "problem" : "done"}>
              {!linkedAddress ? "No wallet is linked to your institution yet"
                : state === "different_account" ? <><strong className="font-semibold">Different account selected.</strong> Linked <Address value={linkedAddress} />, connected <Address value={connectedAddress} />.</>
                : `Wallet linked to ${institutionName}`}
            </StepRow>
            <StepRow state={onCertificateNetwork === null ? "todo" : onCertificateNetwork ? "done" : "problem"}>
              {onCertificateNetwork === false
                ? <><strong className="font-semibold">Wrong network.</strong> You are on {networkName}; certificates are recorded on Polygon Amoy.</>
                : onCertificateNetwork ? "On Polygon Amoy, the network certificates are recorded on" : "Certificates are recorded on the Polygon Amoy network"}
            </StepRow>
            <StepRow state={approved ? "done" : linkedAddress ? "problem" : "todo"}>
              {approved ? "Approved to issue by the platform" : linkedAddress ? <><strong className="font-semibold">Waiting for platform approval.</strong> An administrator must approve your wallet.</> : "Approval by the platform, once a wallet is linked"}
            </StepRow>
          </ol>
        </div>
        <NextStep {...props} />
      </div>
      {children && <div className="flex flex-col gap-3 border-t border-neutral-100 px-6 py-4 empty:hidden max-md:px-4">{children}</div>}
    </Card>
  );
}

/** What to do now, with its button. */
function NextStep({ state, connectedAddress, linkedAddress, institutionName, busy, onConnect, onLink, onSwitchNetwork }: WalletStatusProps) {
  const ready = state === "ready";
  const steps: Record<WalletState, { title: string; text: ReactNode; action?: ReactNode }> = {
    no_extension: {
      title: "Install MetaMask",
      text: "It is a free browser extension. Reload this page once it is installed.",
      action: <a className={buttonStyles({ variant: "primary" })} href="https://metamask.io/download/" rel="noreferrer" target="_blank">Install MetaMask<ExternalLink aria-hidden="true" className="size-4" /><span className="sr-only"> (opens in a new tab)</span></a>,
    },
    not_connected: {
      title: "Connect your wallet",
      text: "MetaMask will ask which account to use. Connecting costs nothing and signs nothing.",
      action: <Button loading={busy} loadingText="Connecting…" onClick={onConnect} variant="primary">Connect wallet</Button>,
    },
    not_linked: {
      title: "Link this wallet to your institution",
      text: <>Certificates will be signed by <Address value={connectedAddress} />. To use another one, switch accounts in MetaMask first.</>,
      action: <Button loading={busy} loadingText="Linking wallet…" onClick={onLink} variant="primary">Link this wallet</Button>,
    },
    waiting_approval: {
      title: "Waiting for platform approval",
      text: `The platform administrator has to approve ${institutionName} before it can issue. There is nothing more for you to do here.`,
    },
    different_account: {
      title: "Switch accounts in MetaMask",
      text: <>Open MetaMask and choose the account <Address value={linkedAddress} />, the one linked to your institution. This page updates by itself.</>,
    },
    wrong_network: {
      title: "Switch to Polygon Amoy to issue",
      text: "MetaMask will ask you to confirm. It costs nothing on this test network.",
      action: <Button loading={busy} loadingText="Switching…" onClick={onSwitchNetwork} variant="primary">Switch network</Button>,
    },
    ready: {
      title: "You can issue certificates",
      text: <>Each one is signed by <Address value={linkedAddress} /> on Polygon Amoy.</>,
      action: <a className="text-link rounded-sm text-body-sm font-semibold" href={`${EXPLORER_ADDRESS_URL}${linkedAddress}`} rel="noreferrer" target="_blank">View on the block explorer<span className="sr-only"> (opens in a new tab)</span></a>,
    },
  };
  const step = steps[state];
  return (
    <div className={clsx("flex min-w-0 flex-1 flex-col justify-center gap-3 border-t px-6 py-5 text-body-sm max-md:px-4 lg:border-t-0 lg:border-l", ready ? "border-success-100 bg-success-50 text-success-900" : "border-warning-100 bg-warning-50 text-warning-900")}>
      <p className="text-body font-semibold">{step.title}</p>
      <p className="wrap-anywhere">{step.text}</p>
      {step.action && <div className="flex max-md:*:flex-1">{step.action}</div>}
    </div>
  );
}

function StepRow({ state, aside, children }: { state: "done" | "problem" | "todo"; aside?: ReactNode; children: ReactNode }) {
  return (
    <li className="flex items-center gap-3 py-2.5 text-body-sm">
      <span
        aria-hidden="true"
        className={clsx("flex size-[22px] shrink-0 items-center justify-center text-white", {
          "rounded-full bg-success-700": state === "done",
          "rounded-sm bg-warning-600 text-code font-semibold": state === "problem",
          "rounded-full border-2 border-neutral-300": state === "todo",
        })}
      >
        {state === "done" ? <Check className="size-3" strokeWidth={3.5} /> : state === "problem" ? "!" : null}
      </span>
      <span className="min-w-0 flex-1 wrap-anywhere"><span className="sr-only">{state === "done" ? "Done: " : state === "problem" ? "Needs attention: " : "Not done: "}</span>{children}</span>
      {aside && <span className="shrink-0 text-neutral-600">{aside}</span>}
    </li>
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

/** The same card while the issuer status is being read. */
export function WalletStatusSkeleton() {
  return (
    <Card aria-busy="true" aria-label="Wallet and issuing authority" className="overflow-hidden">
      <p className="sr-only" role="status">Checking your wallet and issuing authority</p>
      <div className="flex flex-col gap-2.5 border-b border-neutral-100 px-6 py-6 max-md:px-4"><Skeleton className="h-5 w-64 max-w-full" /><Skeleton className="h-3.5 w-96 max-w-full" /></div>
      <div className="flex flex-col gap-6 px-6 py-5 max-md:px-4">{[0, 1, 2, 3].map((row) => <div className="flex items-center gap-3" key={row}><Skeleton className="size-[22px] rounded-full" /><Skeleton className="h-3.5 w-2/5" /></div>)}</div>
    </Card>
  );
}
