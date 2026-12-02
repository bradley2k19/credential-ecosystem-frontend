"use client";

import { clsx } from "clsx";
import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode, type RefObject } from "react";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";

/**
 * Opens a native modal dialog for as long as the component is mounted: the browser keeps focus inside it and makes the
 * page behind it inert. When it unmounts, focus goes back to whatever opened it.
 */
export function useModalDialog(): RefObject<HTMLDialogElement | null> {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    const opener = document.activeElement;
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      dialog?.close();
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
    };
  }, []);
  return ref;
}

interface ModalProps {
  title: ReactNode;
  /** One line under the title: what or whom it is about. */
  description?: ReactNode;
  /** Escape and the close button are ignored while something is being saved. */
  isBusy?: boolean;
  onClose: () => void;
  /** The actions, under a line at the bottom. */
  footer?: ReactNode;
  children: ReactNode;
  testId?: string;
}

/** A centred dialog. Closing is always the parent's decision, through `onClose`. */
export function Dialog({ title, description, isBusy = false, onClose, footer, children, testId, size = "md" }: ModalProps & { size?: "sm" | "md" | "lg" | "xl" }) {
  const titleId = useId();
  const ref = useModalDialog();
  return (
    <dialog
      aria-labelledby={titleId}
      className={clsx(
        "m-auto max-h-[92dvh] w-[calc(100%-2rem)] overflow-hidden rounded-xl bg-white text-neutral-900 shadow-lg backdrop:bg-scrim open:flex open:flex-col",
        { sm: "max-w-[480px]", md: "max-w-[560px]", lg: "max-w-3xl", xl: "max-w-5xl" }[size],
      )}
      data-testid={testId}
      onCancel={(event) => { event.preventDefault(); if (!isBusy) onClose(); }}
      ref={ref}
    >
      <div className="flex items-start justify-between gap-3 px-6 pt-5 pb-3 max-md:px-4">
        <div className="min-w-0">
          <h2 className="font-serif text-h2 wrap-anywhere" id={titleId}>{title}</h2>
          {description && <p className="mt-0.5 text-body-sm wrap-anywhere text-neutral-600">{description}</p>}
        </div>
        <IconButton className="-mt-1 -mr-2" disabled={isBusy} label="Close" onClick={onClose}><X aria-hidden="true" /></IconButton>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-6 pt-1 pb-5 max-md:px-4">{children}</div>
      {footer && <ModalFooter>{footer}</ModalFooter>}
    </dialog>
  );
}

/** A side panel over the page, for forms that belong to the list behind them. Full screen on phones. */
export function Drawer({ title, description, isBusy = false, onClose, footer, children, testId }: ModalProps) {
  const titleId = useId();
  const ref = useModalDialog();
  return (
    <dialog
      aria-labelledby={titleId}
      className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-none animate-drawer-in overflow-hidden bg-white text-neutral-900 shadow-lg backdrop:bg-scrim open:flex open:flex-col md:max-w-[480px]"
      data-testid={testId}
      onCancel={(event) => { event.preventDefault(); if (!isBusy) onClose(); }}
      ref={ref}
    >
      <div className="flex items-center justify-between gap-3 border-b border-neutral-100 px-6 py-4 max-md:px-4">
        <div className="min-w-0">
          <h2 className="font-serif text-h2" id={titleId}>{title}</h2>
          {description && <p className="mt-0.5 text-body-sm text-neutral-600">{description}</p>}
        </div>
        <IconButton className="-mr-2" disabled={isBusy} label="Close" onClick={onClose}><X aria-hidden="true" /></IconButton>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-5 max-md:px-4">{children}</div>
      {footer && <ModalFooter>{footer}</ModalFooter>}
    </dialog>
  );
}

function ModalFooter({ children }: { children: ReactNode }) {
  return <div className="flex shrink-0 flex-wrap justify-end gap-2.5 border-t border-neutral-100 bg-neutral-25 px-6 py-3.5 max-md:flex-col-reverse max-md:px-4">{children}</div>;
}

/**
 * The confirmation before a destructive or irreversible action. It always says what will happen and what will not.
 * `children` is for a required reason; `error` keeps the dialog open with what went wrong.
 */
export function ConfirmDialog({ title, description, icon, willHappen, willNotHappen, confirmLabel, confirmingLabel, cancelLabel, tone = "danger", isBusy = false, error, onConfirm, onClose, children, testId }: {
  title: string;
  description?: ReactNode;
  icon?: ReactNode;
  willHappen: ReactNode;
  willNotHappen: ReactNode;
  confirmLabel: string;
  confirmingLabel?: string;
  /** Says what stays as it is ("Keep certificate"), so it cannot be confused with the action. */
  cancelLabel: string;
  tone?: "danger" | "default";
  isBusy?: boolean;
  error?: ReactNode;
  onConfirm: () => void;
  onClose: () => void;
  children?: ReactNode;
  testId?: string;
}) {
  const titleId = useId();
  const bodyId = useId();
  const ref = useModalDialog();
  return (
    <dialog
      aria-describedby={bodyId}
      aria-labelledby={titleId}
      className="m-auto max-h-[92dvh] w-[calc(100%-2rem)] max-w-[480px] overflow-y-auto rounded-xl bg-white p-6 text-neutral-900 shadow-lg backdrop:bg-scrim max-md:p-4"
      data-testid={testId}
      onCancel={(event) => { event.preventDefault(); if (!isBusy) onClose(); }}
      ref={ref}
      role="alertdialog"
    >
      <div className="flex items-start gap-3">
        {icon && <span aria-hidden="true" className={clsx("flex size-9 shrink-0 items-center justify-center rounded-full [&_svg]:size-[18px]", tone === "danger" ? "bg-danger-50 text-danger-700" : "bg-brand-50 text-brand-700")}>{icon}</span>}
        <div className="min-w-0">
          <h2 className="text-h3 wrap-anywhere" id={titleId}>{title}</h2>
          {description && <p className="mt-0.5 text-body-sm wrap-anywhere text-neutral-700">{description}</p>}
        </div>
      </div>
      <ul className="mt-4 list-disc space-y-1 pl-5 text-body-sm text-neutral-700" id={bodyId}>
        <li><strong className="font-semibold text-neutral-900">Will happen:</strong> {willHappen}</li>
        <li><strong className="font-semibold text-neutral-900">Will not happen:</strong> {willNotHappen}</li>
      </ul>
      {children && <div className="mt-4">{children}</div>}
      {error && <p className="mt-4 rounded-lg border border-danger-100 bg-danger-50 px-3.5 py-3 text-body-sm text-danger-900" role="alert">{error}</p>}
      <div className="mt-5 flex flex-wrap justify-end gap-2.5 max-md:flex-col-reverse">
        <Button disabled={isBusy} onClick={onClose}>{cancelLabel}</Button>
        <Button loading={isBusy} loadingText={confirmingLabel} onClick={onConfirm} variant={tone === "danger" ? "destructive" : "primary"}>{confirmLabel}</Button>
      </div>
    </dialog>
  );
}
