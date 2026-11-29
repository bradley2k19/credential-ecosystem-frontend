import { getAppOrigin } from "@/lib/appUrl";
import { isCertificateUid } from "@/lib/verification";

/** The origins whose verification links a scanned QR code may carry: the configured app origin and this page's. */
export function allowedQrOrigins() {
  const origins = [getAppOrigin(), typeof window === "undefined" ? "" : window.location.origin];
  return [...new Set(origins.filter(Boolean).map((origin) => origin.replace(/\/+$/, "").toLowerCase()))];
}

/**
 * The certificate ID in a scanned QR code, or null when the code is not a certificate from this system.
 * Accepted: a bare certificate ID, or a link on an allowed origin whose path is exactly /verify/<certificate ID>
 * (any query, such as ?m=qr, is ignored). The link itself is never opened or fetched: only the ID is used.
 */
export function certificateUidFromQr(text: string, origins: string[] = allowedQrOrigins()): string | null {
  const value = text.trim();
  if (isCertificateUid(value)) return value;

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  if (url.username || url.password) return null;
  if (!origins.includes(url.origin.toLowerCase())) return null;

  const match = /^\/verify\/([^/]+)\/?$/.exec(url.pathname);
  if (!match) return null;
  let uid: string;
  try {
    uid = decodeURIComponent(match[1]);
  } catch {
    return null;
  }
  return isCertificateUid(uid) ? uid : null;
}
