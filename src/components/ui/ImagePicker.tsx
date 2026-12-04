import { clsx } from "clsx";
import { ImageUp } from "lucide-react";
import type { ChangeEvent, ReactNode } from "react";
import { AssetImage } from "@/components/AssetImage";
import { buttonStyles } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { formatBytes, type PreparedImage } from "@/lib/imageUpload";

/** An image on a checkerboard, so transparent areas can be seen, or a word about why there is none. */
export function ImageStage({ src, path, alt, empty, caption, className }: {
  /** A prepared image in the browser, or the API path of a saved one. */
  src?: string;
  path?: string | null;
  alt: string;
  empty?: ReactNode;
  caption?: string;
  className?: string;
}) {
  const shown = Boolean(src || path);
  return (
    <figure className="min-w-0">
      {caption && <figcaption className="mono-label mb-2 text-[11px]! text-neutral-600">{caption}</figcaption>}
      <div className={clsx("flex items-center justify-center overflow-hidden border p-2.5", shown ? "checkerboard border-line" : "border-dashed border-neutral-300 bg-white text-center text-body-sm text-neutral-600", className)}>
        {shown ? <AssetImage alt={alt} className="max-h-full max-w-full object-contain" path={src ? undefined : path} src={src} /> : empty}
      </div>
    </figure>
  );
}

/** A button that opens the file chooser. The hidden input stays inside it, so the page never scrolls to it. */
export function FileButton({ id, children, disabled = false, variant = "secondary", onFile }: {
  id: string;
  children: ReactNode;
  disabled?: boolean;
  variant?: "primary" | "secondary";
  onFile: (event: ChangeEvent<HTMLInputElement>) => void;
}) {
  return (
    <label className={clsx(buttonStyles({ variant }), "relative cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-offset-2", disabled && "pointer-events-none opacity-60")} htmlFor={id}>
      <ImageUp aria-hidden="true" className="size-[18px]" />
      {children}
      <input accept="image/png,image/jpeg" className="sr-only" disabled={disabled} id={id} onChange={onFile} type="file" />
    </label>
  );
}

/** A chosen image before it is saved: with and without its white background, and its size. */
export function ChosenImage({ original, cleaned, removeWhite, what, disabled, onRemoveWhite, className }: {
  original: PreparedImage;
  /** The same image with near-white pixels made transparent, once it was asked for. */
  cleaned: PreparedImage | null;
  removeWhite: boolean;
  /** "logo", "seal", "signature" */
  what: string;
  disabled: boolean;
  onRemoveWhite: (checked: boolean) => void;
  /** The height of each picture. */
  className: string;
}) {
  const both = removeWhite && cleaned;
  const selected = both || original;
  return (
    <div className="flex flex-col gap-3">
      {both ? (
        <div className="grid grid-cols-2 gap-3">
          <ImageStage alt={`Before: new ${what}`} caption="Before" className={className} src={original.previewUrl} />
          <ImageStage alt={`After: new ${what}`} caption="After" className={className} src={cleaned.previewUrl} />
        </div>
      ) : <ImageStage alt={`New ${what}`} className={className} src={original.previewUrl} />}
      <Checkbox checked={removeWhite} disabled={disabled} onChange={(event) => onRemoveWhite(event.target.checked)}>Remove white background</Checkbox>
      <p className="text-code text-neutral-600">Ready to upload: {selected.width} × {selected.height} px, {formatBytes(selected.sizeBytes)} ({selected.mimeType === "image/png" ? "PNG" : "JPEG"})</p>
    </div>
  );
}
