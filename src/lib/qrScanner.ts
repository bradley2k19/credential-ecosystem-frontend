import { certificateUidFromQr } from "@/lib/qrPayload";

/**
 * The QR decoder, shared by the camera dialog and the photo buttons. It is qr-scanner (pinned), loaded on first use only.
 * It uses the browser's BarcodeDetector where available and otherwise its own decoder in a web worker, so it works in
 * every current browser. Everything is decoded on this device: no frame or photo is ever sent anywhere.
 */

export type QrScannerModule = typeof import("qr-scanner");

export const NOT_A_CERTIFICATE_MESSAGE = "This QR code is not a certificate from this system.";
export const LOAD_FAILED_MESSAGE = "The scanner couldn't be loaded. Check your connection and try again.";
const NO_CODE_IN_PHOTO = "No QR code was found in this photo. Try a sharper photo taken closer to the code.";

let scannerModule: Promise<QrScannerModule> | null = null;

/** Loads the decoder on first use only; a failed load can be tried again. */
export function loadScanner() {
  scannerModule ??= import("qr-scanner").catch((error: unknown) => {
    scannerModule = null;
    throw error;
  });
  return scannerModule;
}

/** The certificate ID in a photo of a QR code, or why there is none. The photo never leaves the browser. */
export async function readCertificatePhoto(file: File): Promise<{ certificateUid: string; refusal?: undefined } | { certificateUid?: undefined; refusal: string }> {
  let QrScanner: QrScannerModule["default"];
  try {
    QrScanner = (await loadScanner()).default;
  } catch {
    return { refusal: LOAD_FAILED_MESSAGE };
  }
  let data: string;
  try {
    ({ data } = await QrScanner.scanImage(file, { returnDetailedScanResult: true }));
  } catch {
    return { refusal: NO_CODE_IN_PHOTO };
  }
  const certificateUid = certificateUidFromQr(data);
  return certificateUid ? { certificateUid } : { refusal: NOT_A_CERTIFICATE_MESSAGE };
}
