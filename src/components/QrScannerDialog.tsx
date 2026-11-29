"use client";

import { ImageUp, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { Modal } from "@/components/Modal";
import { certificateUidFromQr } from "@/lib/qrPayload";

/**
 * Scans a certificate's QR code with the device camera or from a photo. Everything happens in this browser: no
 * camera frame or photo is ever sent anywhere, and a scanned link is never opened. Only a certificate ID (bare,
 * or in a /verify/<id> link on this app's origin) is accepted; anything else is refused and scanning goes on.
 *
 * The decoder is qr-scanner (pinned), loaded only when a scanner opens. It uses the browser's BarcodeDetector
 * where available and otherwise its own decoder in a web worker, so it works in every current browser.
 */

type QrScannerModule = typeof import("qr-scanner");
type QrEngine = Awaited<ReturnType<QrScannerModule["default"]["createQrEngine"]>>;

export const NOT_A_CERTIFICATE_MESSAGE = "This QR code is not a certificate from this system.";
const NO_CODE_IN_PHOTO = "No QR code was found in this photo. Try a sharper photo taken closer to the code.";
const SCAN_INTERVAL_MS = 250;

type CameraState = "starting" | "scanning" | "insecure" | "unsupported" | "denied" | "no-camera" | "unavailable" | "load-failed";

const cameraMessages: Record<Exclude<CameraState, "scanning">, string> = {
  starting: "Starting the camera...",
  insecure: "The camera can only be used on a secure (https) page. You can still choose a photo of the QR code.",
  unsupported: "This browser can't use a camera for scanning. You can still choose a photo of the QR code.",
  denied: "Camera access was blocked. Allow camera access for this site in your browser settings and try again, or choose a photo of the QR code.",
  "no-camera": "No camera was found on this device. Choose a photo of the QR code instead.",
  unavailable: "The camera couldn't be started. It may be in use by another app. Try again, or choose a photo of the QR code.",
  "load-failed": "The scanner couldn't be loaded. Check your connection and try again.",
};

const canRetry = new Set<CameraState>(["denied", "no-camera", "unavailable", "load-failed"]);

let scannerModule: Promise<QrScannerModule> | null = null;

/** Loads the decoder on first use only; a failed load can be tried again. */
function loadScanner() {
  scannerModule ??= import("qr-scanner").catch((error: unknown) => {
    scannerModule = null;
    throw error;
  });
  return scannerModule;
}

/** Whether this page can use a camera at all (checked before asking for one). */
function cameraEnvironment(): CameraState {
  if (typeof window === "undefined") return "starting";
  if (!window.isSecureContext) return "insecure";
  if (!navigator.mediaDevices?.getUserMedia) return "unsupported";
  return "starting";
}

function cameraErrorState(error: unknown): CameraState {
  const name = error instanceof DOMException || error instanceof Error ? error.name : "";
  if (name === "NotAllowedError" || name === "SecurityError" || name === "PermissionDeniedError") return "denied";
  if (name === "NotFoundError" || name === "DevicesNotFoundError" || name === "OverconstrainedError") return "no-camera";
  return "unavailable";
}

function stopStream(stream: MediaProvider | null | undefined) {
  if (stream instanceof MediaStream) for (const track of stream.getTracks()) track.stop();
}

export function QrScannerDialog({ onClose, onScan, title = "Scan a certificate QR code" }: {
  onClose: () => void;
  /** Called once with the certificate ID, after the camera has been stopped. */
  onScan: (certificateUid: string) => void;
  title?: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const stopCameraRef = useRef<() => void>(() => undefined);
  const onScanRef = useRef(onScan);
  const acceptedRef = useRef(false);
  const [cameraState, setCameraState] = useState<CameraState>(cameraEnvironment);
  const [attempt, setAttempt] = useState(0);
  const [refusal, setRefusal] = useState("");
  const [isReadingPhoto, setIsReadingPhoto] = useState(false);

  useEffect(() => {
    onScanRef.current = onScan;
  });

  // Starts the camera on open (and on "Try again"); stops it on close, on accept and on unmount.
  useEffect(() => {
    if (cameraEnvironment() !== "starting") return;
    const video = videoRef.current;
    if (!video) return;
    let stopped = false;
    let stream: MediaStream | null = null;
    let engine: QrEngine | null = null;
    let timer: number | undefined;

    const stopCamera = () => {
      stopped = true;
      window.clearTimeout(timer);
      stopStream(stream);
      stopStream(video.srcObject);
      video.srcObject = null;
      if (engine instanceof Worker) engine.terminate();
      engine = null;
    };
    stopCameraRef.current = stopCamera;

    const accept = (certificateUid: string) => {
      if (acceptedRef.current) return;
      acceptedRef.current = true;
      stopCamera();
      onScanRef.current(certificateUid);
    };

    void (async () => {
      let QrScanner: QrScannerModule["default"];
      try {
        QrScanner = (await loadScanner()).default;
      } catch {
        if (!stopped) setCameraState("load-failed");
        return;
      }
      if (stopped) return;
      try {
        // The rear camera where there is one; any camera otherwise.
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
      } catch (error) {
        if (!stopped) setCameraState(cameraErrorState(error));
        return;
      }
      if (stopped) {
        stopStream(stream);
        return;
      }
      video.srcObject = stream;
      await video.play().catch(() => undefined);
      try {
        engine = await QrScanner.createQrEngine();
      } catch {
        if (!stopped) {
          stopCamera();
          setCameraState("load-failed");
        }
        return;
      }
      if (stopped) {
        if (engine instanceof Worker) engine.terminate();
        return;
      }
      setCameraState("scanning");

      const canvas = document.createElement("canvas");
      const scanFrame = async () => {
        if (stopped) return;
        if (video.readyState >= 2 && video.videoWidth > 0 && engine) {
          try {
            const { data } = await QrScanner.scanImage(video, { qrEngine: engine, canvas, returnDetailedScanResult: true });
            if (stopped) return;
            const certificateUid = certificateUidFromQr(data);
            if (certificateUid) {
              accept(certificateUid);
              return;
            }
            setRefusal(NOT_A_CERTIFICATE_MESSAGE);
          } catch {
            // No QR code in this frame: keep looking.
          }
        }
        if (!stopped) timer = window.setTimeout(() => void scanFrame(), SCAN_INTERVAL_MS);
      };
      void scanFrame();
    })();

    return stopCamera;
  }, [attempt]);

  function retryCamera() {
    setCameraState(cameraEnvironment());
    setRefusal("");
    setAttempt((current) => current + 1);
  }

  async function handlePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Allows choosing the same photo again.
    event.target.value = "";
    if (!file) return;
    setRefusal("");
    setIsReadingPhoto(true);
    try {
      let QrScanner: QrScannerModule["default"];
      try {
        QrScanner = (await loadScanner()).default;
      } catch {
        setRefusal(cameraMessages["load-failed"]);
        return;
      }
      let data: string;
      try {
        // Decoded here, in the browser: the photo is never uploaded.
        ({ data } = await QrScanner.scanImage(file, { returnDetailedScanResult: true }));
      } catch {
        setRefusal(NO_CODE_IN_PHOTO);
        return;
      }
      const certificateUid = certificateUidFromQr(data);
      if (!certificateUid) {
        setRefusal(NOT_A_CERTIFICATE_MESSAGE);
        return;
      }
      if (acceptedRef.current) return;
      acceptedRef.current = true;
      stopCameraRef.current();
      onScanRef.current(certificateUid);
    } finally {
      setIsReadingPhoto(false);
    }
  }

  const scanning = cameraState === "scanning";
  return (
    <Modal onClose={onClose} testId="qr-scanner-dialog" title={title}>
      <p className="mt-1 text-sm text-slate-600">Point the camera at the QR code printed on the certificate. The code is read on this device; nothing is uploaded.</p>

      <div className="relative mt-4 aspect-square w-full overflow-hidden rounded-xl bg-slate-900 sm:aspect-[4/3]">
        <video
          aria-label="Camera preview"
          className={`h-full w-full object-cover ${scanning ? "" : "invisible"}`}
          data-testid="qr-scanner-video"
          muted
          playsInline
          ref={videoRef}
        />
        {scanning && <div aria-hidden="true" className="pointer-events-none absolute inset-[14%] rounded-lg border-2 border-white/80 shadow-[0_0_0_9999px_rgba(15,23,42,0.35)]" />}
        {!scanning && (
          <div className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm leading-6 text-slate-100" data-testid="qr-scanner-camera-message">
            {cameraMessages[cameraState]}
          </div>
        )}
      </div>
      <p aria-live="polite" className="sr-only">{scanning ? "Camera on. Scanning for a QR code." : cameraMessages[cameraState as Exclude<CameraState, "scanning">]}</p>

      {refusal && <p className="mt-4 rounded-md border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950" role="alert">{refusal}</p>}

      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:justify-end">
        {canRetry.has(cameraState) && (
          <button className="inline-flex items-center justify-center gap-2 rounded-md border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50" onClick={retryCamera} type="button">
            <RotateCcw aria-hidden="true" className="h-4 w-4" />
            Try the camera again
          </button>
        )}
        <label className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-md border border-teal-700 px-4 py-2.5 text-sm font-semibold text-teal-800 focus-within:ring-2 focus-within:ring-teal-200 hover:bg-teal-50 ${isReadingPhoto ? "pointer-events-none opacity-60" : ""}`}>
          <ImageUp aria-hidden="true" className="h-4 w-4" />
          {isReadingPhoto ? "Reading photo..." : "Choose a photo"}
          <input accept="image/*" className="sr-only" disabled={isReadingPhoto} onChange={handlePhoto} type="file" />
        </label>
        <button className="rounded-md px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100" onClick={onClose} type="button">Cancel</button>
      </div>
    </Modal>
  );
}
