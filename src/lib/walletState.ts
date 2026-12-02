/**
 * A read-only look at the browser wallet, for showing its state on a page: nothing here asks the person anything, signs
 * or switches. Connecting, switching network and signing stay in lib/wallet.ts.
 */

/** Polygon Amoy, the test network certificates are recorded on (the same id as in lib/wallet.ts). */
const AMOY_CHAIN_ID = 80002;

const NETWORK_NAMES: Record<number, string> = { 1: "Ethereum", 10: "Optimism", 56: "BNB Smart Chain", 137: "Polygon", 8453: "Base", 42161: "Arbitrum", 11155111: "the Ethereum Sepolia test network" };

export interface WalletSnapshot {
  /** The account this site may see, or "" when it is not connected. */
  address: string;
  chainId: number | null;
}

export const isCertificateNetwork = (chainId: number | null) => chainId === AMOY_CHAIN_ID;

export const networkName = (chainId: number | null) => (chainId !== null && NETWORK_NAMES[chainId]) || "another network";

const chainIdOf = (value: unknown) => {
  const id = Number.parseInt(String(value), 16);
  return Number.isFinite(id) ? id : null;
};

/** The connected account and network, without any prompt. Null when there is no wallet or it does not answer. */
export async function readWallet(): Promise<WalletSnapshot | null> {
  const provider = typeof window === "undefined" ? undefined : window.ethereum;
  if (!provider) return null;
  try {
    const [accounts, chainId] = await Promise.all([provider.request({ method: "eth_accounts" }), provider.request({ method: "eth_chainId" })]);
    const address = Array.isArray(accounts) && typeof accounts[0] === "string" ? accounts[0] : "";
    return { address, chainId: chainIdOf(chainId) };
  } catch {
    return null;
  }
}

/** Calls `listener` when the person switches network in the wallet. Returns the function that stops it. */
export function subscribeToNetworkChanged(listener: (chainId: number | null) => void) {
  // lib/wallet.ts types only the account event; wallets send this one in the same way.
  const provider = (typeof window === "undefined" ? undefined : window.ethereum) as unknown as {
    on(event: "chainChanged", listener: (chainId: unknown) => void): void;
    removeListener(event: "chainChanged", listener: (chainId: unknown) => void): void;
  } | undefined;
  if (!provider) return () => {};
  const handle = (chainId: unknown) => listener(chainIdOf(chainId));
  provider.on("chainChanged", handle);
  return () => provider.removeListener("chainChanged", handle);
}
