import { clsx } from "clsx";
import { Check, ExternalLink } from "lucide-react";
import { useId, type ReactNode } from "react";
import { Block, BlockHeader } from "@/components/ui/Block";
import { Button, buttonStyles } from "@/components/ui/Button";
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
  /** Messages under the steps. */
  children?: ReactNode;
}

const EXPLORER_ADDRESS_URL = "https://amoy.polygonscan.com/address/";
const shortAddress = (address: string) => shortenAddress(address).replace("...", "…");

function Address({ value }: { value: string }) {
  return <span className="font-mono text-[0.9em] whitespace-nowrap" title={value}>{shortAddress(value)}</span>;
}

const action = "rounded-none!";

/** The wallet and issuing authority: every step with its state, and beside them the next thing to do. */
export function WalletStatusCard(props: WalletStatusProps) {
  const { state, institutionName, connectedAddress, linkedAddress, approved, onCertificateNetwork, networkName, children } = props;
  const titleId = useId();
  const pill = state === "ready" ? "ready" : state === "waiting_approval" ? "waiting" : "action";

  return (
    <Block aria-labelledby={titleId} data-wallet-state={state}>
      <BlockHeader
        aside={<StatusPill set="setup" value={pill} />}
        description={<>Your wallet signs the public record of each certificate. <WalletExplanation /></>}
        id={titleId}
        title="Wallet and issuing authority"
      />
      <div className="grid items-start gap-x-14 gap-y-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <ol className="border-b border-line">
          <StepRow state={state === "no_extension" || state === "not_connected" ? "todo" : "done"}>
            {state === "no_extension" ? <><strong className="font-semibold">No wallet extension found.</strong> You need MetaMask in this browser to issue certificates.</>
              : state === "not_connected" ? <><strong className="font-semibold">Wallet not connected.</strong> MetaMask is installed, but this site cannot see your account.</>
              : "MetaMask installed and connected"}
          </StepRow>
          <StepRow state={!linkedAddress ? "todo" : state === "different_account" ? "problem" : "done"}>
            {!linkedAddress ? "No wallet is linked to your institution yet"
              : state === "different_account" ? <><strong className="font-semibold">Different account selected.</strong> Linked <Address value={linkedAddress} />, connected <Address value={connectedAddress} />.</>
              : <>Wallet linked to {institutionName}: <Address value={linkedAddress} /></>}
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
        <div className="flex flex-col gap-3">
          <NextStep {...props} />
          {children}
        </div>
      </div>
    </Block>
  );
}

/** What to do now, with its button. */
function NextStep({ state, connectedAddress, linkedAddress, institutionName, busy, onConnect, onLink, onSwitchNetwork }: WalletStatusProps) {
  const steps: Record<WalletState, { title: string; text: ReactNode; action?: ReactNode }> = {
    no_extension: {
      title: "Install MetaMask",
      text: "It is a free browser extension. Reload this page once it is installed.",
      action: <a className={`${buttonStyles({ size: "lg", variant: "primary" })} ${action}`} href="https://metamask.io/download/" rel="noreferrer" target="_blank">Install MetaMask<ExternalLink aria-hidden="true" className="size-4" /><span className="sr-only"> (opens in a new tab)</span></a>,
    },
    not_connected: {
      title: "Connect your wallet",
      text: "MetaMask will ask which account to use. Connecting costs nothing and signs nothing.",
      action: <Button className={action} loading={busy} loadingText="Connecting…" onClick={onConnect} size="lg" variant="primary">Connect wallet</Button>,
    },
    not_linked: {
      title: "Link this wallet to your institution",
      text: <>Certificates will be signed by <Address value={connectedAddress} />. To use another one, switch accounts in MetaMask first.</>,
      action: <Button className={action} loading={busy} loadingText="Linking wallet…" onClick={onLink} size="lg" variant="primary">Link this wallet</Button>,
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
      action: <Button className={action} loading={busy} loadingText="Switching…" onClick={onSwitchNetwork} size="lg" variant="primary">Switch network</Button>,
    },
    ready: {
      title: "You can issue certificates",
      text: <>Each one is signed by <Address value={linkedAddress} /> on Polygon Amoy.</>,
      action: <a className="text-link rounded-sm text-[15px]/[22px] font-semibold" href={`${EXPLORER_ADDRESS_URL}${linkedAddress}`} rel="noreferrer" target="_blank">View on the block explorer<span className="sr-only"> (opens in a new tab)</span></a>,
    },
  };
  const step = steps[state];
  return (
    <div className={clsx("flex min-w-0 flex-col gap-1.5 border-l-8 bg-white px-5 py-5", state === "ready" ? "border-success-700" : "border-warning-700")}>
      <p className="text-h3">{step.title}</p>
      <p className="text-[15px]/[23px] wrap-anywhere text-neutral-700">{step.text}</p>
      {step.action && <div className="mt-2.5 flex max-md:*:flex-1">{step.action}</div>}
    </div>
  );
}

function StepRow({ state, children }: { state: "done" | "problem" | "todo"; children: ReactNode }) {
  return (
    <li className="flex gap-3 border-t border-line py-3 text-body">
      <span
        aria-hidden="true"
        className={clsx("flex size-6 shrink-0 items-center justify-center text-white", {
          "rounded-full bg-success-700": state === "done",
          "bg-warning-700 text-body-sm font-semibold": state === "problem",
          "rounded-full border-2 border-neutral-300": state === "todo",
        })}
      >
        {state === "done" ? <Check className="size-3.5" strokeWidth={3.5} /> : state === "problem" ? "!" : null}
      </span>
      <span className="min-w-0 wrap-anywhere"><span className="sr-only">{state === "done" ? "Done: " : state === "problem" ? "Needs attention: " : "Not done: "}</span>{children}</span>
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

/** The same block while the issuer status is being read. */
export function WalletStatusSkeleton() {
  return (
    <Block aria-busy="true" aria-label="Wallet and issuing authority">
      <p className="sr-only" role="status">Checking your wallet and issuing authority</p>
      <div className="flex flex-col gap-3 pt-5 pb-5"><Skeleton className="h-3 w-64 max-w-full" /><Skeleton className="h-3.5 w-96 max-w-full" /></div>
      <div className="border-b border-line lg:w-1/2">{[0, 1, 2, 3].map((row) => <div className="flex items-center gap-3 border-t border-line py-3" key={row}><Skeleton className="size-6 rounded-full" /><Skeleton className="h-3.5 w-2/5" /></div>)}</div>
    </Block>
  );
}
