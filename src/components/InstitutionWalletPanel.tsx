"use client";

import { useEffect, useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Card } from "@/components/ui/Card";
import { ErrorState } from "@/components/ui/states";
import { WalletStatusCard, WalletStatusSkeleton, type WalletState } from "@/components/WalletStatusCard";
import { useInstitutionProfile } from "@/context/InstitutionProfileContext";
import { getInstitutionIssuerStatus, linkInstitutionWallet, type IssuerStatus } from "@/lib/api";
import { connectWallet, hasInjectedWallet, isSameAddress, subscribeToAccountsChanged, WalletError } from "@/lib/wallet";
import { isCertificateNetwork, networkName, readWallet, subscribeToNetworkChanged } from "@/lib/walletState";

function userMessage(error: unknown) {
  if (error instanceof WalletError) return error.message;
  if (error instanceof Error && error.message.includes("already linked")) return "This wallet is already linked to another institution.";
  return error instanceof Error ? error.message : "The wallet operation could not be completed.";
}

/** The institution's wallet: connecting it, linking it to the account, its network, and whether it may issue. */
export function InstitutionWalletPanel() {
  const { profile } = useInstitutionProfile();
  const [connectedAddress, setConnectedAddress] = useState("");
  const [chainId, setChainId] = useState<number | null>(null);
  const [status, setStatus] = useState<IssuerStatus | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isBusy, setIsBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [statusError, setStatusError] = useState("");

  async function refreshStatus() {
    setStatusError("");
    try {
      setStatus(await getInstitutionIssuerStatus());
    } catch (loadError) {
      setStatusError(userMessage(loadError));
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    const stopAccounts = subscribeToAccountsChanged((address) => {
      setConnectedAddress(address);
      setMessage(address ? "MetaMask account changed." : "Wallet disconnected from this site.");
      setError("");
    });
    const stopNetwork = subscribeToNetworkChanged(setChainId);
    // A wallet that is already connected to this site is recognised without asking anything.
    void readWallet().then((wallet) => {
      if (!active || !wallet) return;
      setConnectedAddress(wallet.address);
      setChainId(wallet.chainId);
    });
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refreshStatus();
    return () => {
      active = false;
      stopAccounts();
      stopNetwork();
    };
  }, []);

  /** Runs one wallet or account action, with its progress and its outcome. */
  async function run(action: () => Promise<string>) {
    setError("");
    setMessage("");
    setIsBusy(true);
    try {
      setMessage(await action());
    } catch (actionError) {
      setError(userMessage(actionError));
    } finally {
      setIsBusy(false);
    }
  }

  /** Connects MetaMask, which also asks to switch to (or add) Polygon Amoy when needed. */
  const connect = (done: string) => run(async () => {
    setConnectedAddress(await connectWallet());
    setChainId((await readWallet())?.chainId ?? null);
    return done;
  });

  const link = () => run(async () => {
    await linkInstitutionWallet(connectedAddress);
    await refreshStatus();
    return "Wallet linked to your institution.";
  });

  if (isLoading) return <WalletStatusSkeleton />;
  if (!status) {
    return (
      <Card aria-label="Wallet and issuing authority" className="p-4 md:p-6">
        <ErrorState onRetry={() => { setIsLoading(true); void refreshStatus(); }} title="We could not read your issuing authority">{statusError}</ErrorState>
      </Card>
    );
  }

  const linkedAddress = status.walletAddress ?? "";
  const approved = status.isIssuer === true;
  const state: WalletState = !hasInjectedWallet() ? "no_extension"
    : !connectedAddress ? "not_connected"
    : !linkedAddress ? "not_linked"
    : !approved ? "waiting_approval"
    : !isSameAddress(linkedAddress, connectedAddress) ? "different_account"
    : !isCertificateNetwork(chainId) ? "wrong_network"
    : "ready";

  return (
    <WalletStatusCard
      approved={approved}
      busy={isBusy}
      connectedAddress={connectedAddress}
      institutionName={profile?.name ?? "your institution"}
      linkedAddress={linkedAddress}
      networkName={networkName(chainId)}
      onCertificateNetwork={connectedAddress ? isCertificateNetwork(chainId) : null}
      onConnect={() => void connect(linkedAddress ? "Wallet connected." : "Wallet connected. Link it to your institution to continue.")}
      onLink={() => void link()}
      onSwitchNetwork={() => void connect("You are on Polygon Amoy.")}
      state={state}
    >
      {(message || error) && (
        <>
          {error && <Alert tone="danger">{error}</Alert>}
          {message && <Alert tone="success">{message}</Alert>}
        </>
      )}
    </WalletStatusCard>
  );
}
