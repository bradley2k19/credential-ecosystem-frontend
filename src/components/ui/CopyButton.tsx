"use client";

import { clsx } from "clsx";
import { Check, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import { shortenMiddle } from "@/lib/format";

const COPIED_FOR_MS = 2000;

type CopyState = "idle" | "copied" | "failed";

/** Copies a value and remembers for a moment (or for good, with `keepCopied`) that it was copied. */
function useCopy(value: string, keepCopied: boolean) {
  const [state, setState] = useState<CopyState>("idle");
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function copy() {
    window.clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(value);
      setState("copied");
      if (!keepCopied) timer.current = window.setTimeout(() => setState("idle"), COPIED_FOR_MS);
    } catch {
      setState("failed");
    }
  }
  return { state, copy };
}

/** "Copy", then "Copied". `what` completes the name for screen readers: "Copy temporary password". */
export function CopyButton({ value, what, keepCopied = false }: { value: string; what: string; keepCopied?: boolean }) {
  const { state, copy } = useCopy(value, keepCopied);
  return (
    <Button
      className={clsx(state === "copied" && "text-success-700! hover:bg-success-50!")}
      icon={state === "copied" ? <Check aria-hidden="true" className="size-4" strokeWidth={2.5} /> : undefined}
      onClick={() => void copy()}
      size="sm"
      variant="ghost"
    >
      <span>
        <span aria-live="polite">{state === "copied" ? "Copied" : state === "failed" ? "Select it to copy" : "Copy"}</span>
        <span className="sr-only"> {what}</span>
      </span>
    </Button>
  );
}

/** A shortened certificate ID, address or hash. The full value is in its title, and is what gets copied. */
export function ShortId({ value, what, start = 8, end = 4, copyable = true }: { value: string; what: string; start?: number; end?: number; copyable?: boolean }) {
  const { state, copy } = useCopy(value, false);
  return (
    <span className="inline-flex max-w-full items-center gap-1">
      <span className="rounded-sm bg-neutral-50 px-2 py-0.5 font-mono text-code whitespace-nowrap text-neutral-900" title={value}>
        <span aria-hidden="true">{shortenMiddle(value, start, end)}</span>
        <span className="sr-only">{value}</span>
      </span>
      {copyable && (
        <IconButton label={`Copy ${what}`} onClick={() => void copy()} size="sm">
          {state === "copied" ? <Check aria-hidden="true" className="text-success-700" strokeWidth={2.5} /> : <Copy aria-hidden="true" />}
        </IconButton>
      )}
      <span aria-live="polite" className={clsx("text-caption", state === "copied" ? "text-success-700" : "text-neutral-600")}>
        {state === "copied" ? "Copied" : state === "failed" ? "Could not copy" : ""}
      </span>
    </span>
  );
}
