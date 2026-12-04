"use client";

import { Maximize2, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type RefObject } from "react";
import { ScaledCertificate } from "@/components/certificate/ScaledCertificate";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import { certificateFontLoadFamily } from "@/lib/certificateFonts";
import { designFontIds, normalizeDesign, pageSizeMm, type CertificateRenderData, type RenderSnapshot } from "@/lib/certificateDesign";

/** What a certificate is drawn from: a verification result's `render`, or a student's own certificate. */
export interface CertificateDrawing {
  snapshot: RenderSnapshot;
  data: CertificateRenderData;
}

const READY_TIMEOUT_MS = 8000;

function nextFrame() {
  return new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
}

/**
 * Whether the certificate inside `container` is ready to be seen: its page is drawn and its fonts and images
 * have finished loading (or failed: a missing image is simply left out). Gives up waiting after a few seconds.
 */
function useCertificateReady(container: RefObject<HTMLDivElement | null>, render: CertificateDrawing) {
  const [readyFor, setReadyFor] = useState<CertificateDrawing | null>(null);
  useEffect(() => {
    let cancelled = false;
    const settle = async () => {
      // ScaledCertificate measures its width before it draws the page.
      for (let frame = 0; frame < 120 && !container.current?.querySelector("[data-certificate-page]"); frame += 1) await nextFrame();
      const families = designFontIds(normalizeDesign(render.snapshot?.design)).map(certificateFontLoadFamily).filter((family): family is string => Boolean(family));
      const images = Array.from(container.current?.querySelectorAll("img") ?? []);
      await Promise.race([
        Promise.all([
          ...families.flatMap((family) => [document.fonts.load(`400 16px ${family}`), document.fonts.load(`700 16px ${family}`)].map((load) => load.catch(() => undefined))),
          ...images.map((image) => image.decode().catch(() => undefined)),
        ]).then(() => document.fonts.ready),
        new Promise((resolve) => setTimeout(resolve, READY_TIMEOUT_MS)),
      ]);
      await nextFrame();
      if (!cancelled) setReadyFor(render);
    };
    void settle();
    return () => { cancelled = true; };
  }, [container, render]);
  return readyFor === render;
}

/** The "REVOKED" stamp: page markup over the drawn certificate, never part of the renderer. */
function RevokedStamp() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden select-none" style={{ containerType: "inline-size" }}>
      <span
        className="-rotate-[24deg] rounded-md border-4 border-danger-700 bg-white/70 px-[0.35em] py-[0.08em] leading-none font-semibold tracking-[0.12em] text-danger-700"
        data-revoked-stamp=""
        style={{ fontSize: "clamp(38px, 11cqw, 64px)" }}
      >
        REVOKED
      </span>
    </div>
  );
}

/** One drawing of the certificate (with the stamp when revoked), behind a skeleton until it is ready. */
function CertificateView({ render, revoked }: { render: CertificateDrawing; revoked: boolean }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const ready = useCertificateReady(containerRef, render);
  const page = pageSizeMm(normalizeDesign(render.snapshot?.design).page);

  return (
    <div className="relative">
      <div aria-hidden={!ready} className={ready ? "" : "invisible"} ref={containerRef}>
        <div className={revoked ? "relative bg-white" : "relative"}>
          <div className={revoked ? "opacity-55" : ""}><ScaledCertificate data={render.data} snapshot={render.snapshot} /></div>
          {revoked && <RevokedStamp />}
        </div>
      </div>
      {!ready && (
        <div
          aria-label="Loading the certificate"
          className="absolute inset-x-0 top-0 animate-pulse rounded-sm bg-neutral-200"
          data-certificate-skeleton=""
          role="status"
          style={{ aspectRatio: `${page.width} / ${page.height}` }}
        />
      )}
    </div>
  );
}

/** The enlarged view: a modal at up to actual size, scrollable, closed by its button, Escape or a tap outside. */
function EnlargedCertificate({ render, revoked, institutionName, onClose }: { render: CertificateDrawing; revoked: boolean; institutionName: string; onClose: () => void }) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [actualSize, setActualSize] = useState(false);
  const page = pageSizeMm(normalizeDesign(render.snapshot?.design).page);
  // 1 mm = 3.7795 px: the certificate's true width, the most the shared renderer is ever drawn at.
  const actualWidthPx = Math.round(page.width * 3.7795);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      aria-labelledby={titleId}
      className="m-auto h-[94dvh] max-h-none w-[min(96vw,1240px)] max-w-none overflow-hidden rounded-xl bg-white p-0 text-neutral-900 shadow-lg backdrop:bg-scrim"
      // A click on the dialog itself (not its contents) is a tap outside the certificate.
      onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}
      onClose={onClose}
      ref={dialogRef}
    >
      <div className="flex h-full flex-col">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100 py-2.5 pr-2 pl-4">
          <h2 className="min-w-0 font-serif text-h3 wrap-anywhere" id={titleId}>Certificate as issued by {institutionName}</h2>
          <div className="flex items-center gap-2">
            <Button onClick={() => setActualSize(!actualSize)} size="sm">{actualSize ? "Fit to screen" : "Actual size"}</Button>
            <IconButton label="Close" onClick={() => dialogRef.current?.close()}><X aria-hidden="true" /></IconButton>
          </div>
        </div>
        {/* Scrolls in both directions at actual size; pinch-zoom stays available on touch screens. A tap on the
            grey area around the certificate is also a tap outside it (on a phone the dialog fills the screen). */}
        <div
          className="min-h-0 flex-1 overflow-auto overscroll-contain bg-neutral-100 p-4 [touch-action:pan-x_pan-y_pinch-zoom]"
          data-enlarged-scroller=""
          onClick={(event) => {
            const scroller = event.currentTarget;
            if (event.target !== scroller) return;
            // The scroll bars belong to the scroller too; using them must not close the dialog.
            const box = scroller.getBoundingClientRect();
            if (event.clientX - box.left > scroller.clientWidth || event.clientY - box.top > scroller.clientHeight) return;
            dialogRef.current?.close();
          }}
        >
          <div className={actualSize ? "" : "mx-auto"} style={actualSize ? { width: actualWidthPx } : { maxWidth: `calc((94dvh - 7rem) * ${page.width / page.height})` }}>
            <CertificateView render={render} revoked={revoked} />
          </div>
        </div>
      </div>
    </dialog>
  );
}

/**
 * The certificate on a verification result and on the student's own page, drawn by the shared renderer from the snapshot
 * frozen at issuance. `caption` is the line over it. Of the results, only valid and revoked ones have it. There is deliberately no download, print or copy action here. VerificationResult
 * wraps it in an error boundary: a problem while drawing it never affects the verdict.
 */
export function VerifiedCertificate({ render, revoked, caption, look }: {
  render: CertificateDrawing;
  revoked: boolean;
  caption?: string;
  /** Classes of the frame, the caption and the sheet, instead of the app's own. */
  look?: { figure: string; caption: string; sheet: string };
}) {
  const [enlarged, setEnlarged] = useState(false);
  const institutionName = render.snapshot?.institution?.name || render.data.institutionName;

  return (
    <>
      {/* aria-live="off": the result is a live region, and the whole certificate should not be read out when it appears. */}
      <figure aria-live="off" className={look?.figure ?? "flex flex-col gap-3 rounded-xl bg-neutral-100 p-3 @3xl:p-4"}>
        <div className="flex items-center justify-between gap-3">
          <figcaption className={look?.caption ?? "min-w-0 text-code wrap-anywhere text-neutral-700"}>
            {caption ?? `As issued, in ${institutionName}’s certificate design`}
            {revoked && <span className="sr-only"> (revoked)</span>}
          </figcaption>
          <Button icon={<Maximize2 aria-hidden="true" className="size-4 text-brand-700" />} onClick={() => setEnlarged(true)} size="sm">Enlarge</Button>
        </div>
        <div className={look?.sheet}><CertificateView render={render} revoked={revoked} /></div>
      </figure>
      {enlarged && <EnlargedCertificate institutionName={institutionName} onClose={() => setEnlarged(false)} render={render} revoked={revoked} />}
    </>
  );
}
