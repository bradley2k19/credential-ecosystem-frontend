"use client";

import { Image as ImageIcon, RotateCw, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type ChangeEvent } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button, buttonStyles } from "@/components/ui/Button";
import { useModalDialog } from "@/components/ui/Dialog";
import { IconButton } from "@/components/ui/IconButton";
import { certificateUidFromQr } from "@/lib/qrPayload";
import { LOAD_FAILED_MESSAGE, loadScanner, NOT_A_CERTIFICATE_MESSAGE, readCertificatePhoto, type QrScannerModule } from "@/lib/qrScanner";

/**
 * Scans a certificate's QR code with the device camera or from a photo. Everything happens in this browser: no
 * camera frame or photo is ever sent anywhere, and a scanned link is never opened. Only a certificate ID (bare,
 * or in a /verify/<id> link on this app's origin) is accepted; anything else is refused and scanning goes on.
 * Full screen on phones. Load it when somebody scans, not with the page.
 */

type QrEngine = Awaited<ReturnType<QrScannerModule["default"]["createQrEngine"]>>;

const SCAN_INTERVAL_MS = 250;

type CameraState = "starting" | "scanning" | "insecure" | "unsupported" | "denied" | "no-camera" | "unavailable" | "load-failed";

const cameraMessages: Record<Exclude<CameraState, "scanning">, string> = {
  starting: "Starting the camera…",
  insecure: "The camera can only be used on a secure (https) page. You can still choose a photo of the QR code.",
  unsupported: "This browser can't use a camera for scanning. You can still choose a photo of the QR code.",
  denied: "Camera access was blocked. Allow camera access for this site in your browser settings and try again, or choose a photo of the QR code.",
  "no-camera": "No camera was found on this device. Choose a photo of the QR code instead.",
  unavailable: "The camera couldn't be started. It may be in use by another app. Try again, or choose a photo of the QR code.",
  "load-failed": LOAD_FAILED_MESSAGE,
};

const canRetry = new Set<CameraState>(["denied", "no-camera", "unavailable", "load-failed"]);

// The four corners of the frame to hold the code in.
const corners = ["left-0 top-0 rounded-tl-lg border-t-4 border-l-4", "right-0 top-0 rounded-tr-lg border-t-4 border-r-4", "bottom-0 left-0 rounded-bl-lg border-b-4 border-l-4", "right-0 bottom-0 rounded-br-lg border-r-4 border-b-4"];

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

export function QrScannerDialog({ onClose, onScan, title = "Scan the QR code" }: {
  onClose: () => void;
  /** Called once with the certificate ID, after the camera has been stopped. */
  onScan: (certificateUid: string) => void;
  title?: string;
}) {
  const titleId = useId();
  const dialogRef = useModalDialog();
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
    const { certificateUid, refusal: reason } = await readCertificatePhoto(file);
    setIsReadingPhoto(false);
    if (!certificateUid) {
      setRefusal(reason ?? "");
      return;
    }
    if (acceptedRef.current) return;
    acceptedRef.current = true;
    stopCameraRef.current();
    onScanRef.current(certificateUid);
  }

  const scanning = cameraState === "scanning";
  return (
    <dialog
      aria-labelledby={titleId}
      className="m-0 h-dvh max-h-none w-full max-w-none overflow-hidden bg-white text-neutral-900 shadow-lg backdrop:bg-scrim open:flex open:flex-col md:m-auto md:h-fit md:max-h-[92dvh] md:max-w-[520px] md:rounded-xl"
      data-testid="qr-scanner-dialog"
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      ref={dialogRef}
    >
      <div className="flex h-[60px] shrink-0 items-center justify-between bg-neutral-900 pr-2 pl-4 text-white on-charcoal">
        <h2 className="text-h3" id={titleId}>{title}</h2>
        <IconButton className="text-white! hover:bg-white/10!" label="Close scanner" onClick={onClose}><X aria-hidden="true" /></IconButton>
      </div>

      <div className="relative min-h-0 flex-1 overflow-hidden bg-neutral-700 md:aspect-[4/3] md:flex-none">
        <video
          aria-label="Camera preview"
          className={`absolute inset-0 size-full object-cover ${scanning ? "" : "invisible"}`}
          data-testid="qr-scanner-video"
          muted
          playsInline
          ref={videoRef}
        />
        {scanning ? (
          <>
            <div aria-hidden="true" className="pointer-events-none absolute top-1/2 left-1/2 size-[250px] max-h-[70%] max-w-[70%] -translate-x-1/2 -translate-y-[54%]">
              {corners.map((corner) => <span className={`absolute size-12 border-brass-light ${corner}`} key={corner} />)}
            </div>
            {/* Its own dark strip: the camera picture behind it can be any colour. */}
            <p className="absolute inset-x-0 bottom-0 bg-neutral-900/80 px-4 py-3 text-center text-body text-white">Hold the code inside the frame. It scans by itself.</p>
          </>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center p-6 text-center text-body text-white" data-testid="qr-scanner-camera-message">
            <p className="max-w-sm">{cameraMessages[cameraState]}</p>
          </div>
        )}
      </div>
      <p aria-live="polite" className="sr-only">{scanning ? "Camera on. Scanning for a QR code." : cameraMessages[cameraState]}</p>

      <div className="flex shrink-0 flex-col gap-2.5 p-4">
        {refusal && <Alert live="alert" tone="warning">{refusal}</Alert>}
        {canRetry.has(cameraState) && <Button icon={<RotateCw aria-hidden="true" className="size-[18px]" />} onClick={retryCamera} size="xl">Try the camera again</Button>}
        {/* `relative` holds the hidden input in place; without it the input can stretch the page sideways. */}
        <label className={`${buttonStyles({ size: "xl" })} relative cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-offset-2 ${isReadingPhoto ? "pointer-events-none opacity-60" : ""}`}>
          <ImageIcon aria-hidden="true" className="size-5" />
          {isReadingPhoto ? "Reading the photo…" : "Choose a photo instead"}
          <input accept="image/*" className="sr-only" disabled={isReadingPhoto} onChange={handlePhoto} type="file" />
        </label>
        <p className="text-code text-neutral-700">The code is read on this device and nothing is uploaded. The camera stops as soon as you close this.</p>
      </div>
    </dialog>
  );
}
