import { clsx } from "clsx";
import { CloudOff } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";

/** A placeholder block with the size of what will replace it. Decorative: its container says what is loading. */
export function Skeleton({ className }: { className?: string }) {
  return <span aria-hidden="true" className={clsx("block animate-pulse rounded-sm bg-neutral-100", className)} />;
}

/** Simple drawings for empty states. */
const drawings = {
  students: (
    <>
      <rect fill="var(--brand-50)" height="42" rx="6" stroke="var(--brand-200)" width="64" x="4" y="8" />
      <circle cx="26" cy="26" fill="var(--brand-200)" r="7" />
      <path d="M14 42c2-7 7-10 12-10s10 3 12 10" fill="var(--brand-200)" />
      <path d="M44 22h16M44 30h12" stroke="var(--brand-300)" strokeLinecap="round" strokeWidth="3" />
    </>
  ),
  certificate: (
    <>
      <rect fill="var(--parchment)" height="44" rx="4" stroke="var(--parchment-line)" width="52" x="10" y="6" />
      <rect fill="none" height="32" rx="2" stroke="var(--brass-light)" width="40" x="16" y="12" />
      <path d="M24 22h24M28 30h16" stroke="var(--brass-light)" strokeLinecap="round" strokeWidth="3" />
    </>
  ),
  inbox: (
    <>
      <path d="M8 30l10-20h36l10 20v16a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4z" fill="var(--brand-50)" stroke="var(--brand-200)" />
      <path d="M8 30h16l4 6h16l4-6h16" fill="none" stroke="var(--brand-300)" strokeWidth="2" />
    </>
  ),
  scan: (
    <>
      <path d="M14 18v-6a4 4 0 0 1 4-4h6M48 8h6a4 4 0 0 1 4 4v6M58 38v6a4 4 0 0 1-4 4h-6M24 48h-6a4 4 0 0 1-4-4v-6" fill="none" stroke="var(--brand-300)" strokeLinecap="round" strokeWidth="3" />
      <path d="M22 28h28" stroke="var(--brand-200)" strokeLinecap="round" strokeWidth="3" />
    </>
  ),
  bell: (
    <>
      <path d="M22 36c3-3 4-6 4-14a10 10 0 0 1 20 0c0 8 1 11 4 14z" fill="var(--brand-50)" stroke="var(--brand-200)" strokeWidth="2" />
      <path d="M32 42a4 4 0 0 0 8 0" fill="none" stroke="var(--brand-300)" strokeWidth="2" />
    </>
  ),
  search: (
    <>
      <circle cx="32" cy="26" fill="var(--brand-50)" r="14" stroke="var(--brand-300)" strokeWidth="3" />
      <path d="m43 37 10 10" stroke="var(--brand-300)" strokeLinecap="round" strokeWidth="3" />
    </>
  ),
};

/** Nothing to show yet: say why, and offer the next step. */
export function EmptyState({ drawing, title, children, action, className }: {
  drawing: keyof typeof drawings;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={clsx("flex flex-col items-center gap-2 px-4 py-10 text-center", className)}>
      <svg aria-hidden="true" height="56" viewBox="0 0 72 56" width="72">{drawings[drawing]}</svg>
      <p className="text-body font-semibold wrap-anywhere">{title}</p>
      {children && <p className="max-w-[340px] text-body-sm text-neutral-700">{children}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

/** Something could not be loaded: explain, and offer a retry. Dashed and outlined, like every "no answer" state. */
export function ErrorState({ title, children, onRetry, className }: { title: string; children?: ReactNode; onRetry?: () => void; className?: string }) {
  return (
    <div className={clsx("flex flex-col items-center gap-2 rounded-lg border-2 border-dashed border-neutral-300 bg-white p-6 text-center", className)} role="alert">
      <span aria-hidden="true" className="flex size-11 items-center justify-center rounded-lg border-2 border-neutral-600 text-neutral-600"><CloudOff className="size-5" /></span>
      <p className="text-body font-semibold">{title}</p>
      {children && <p className="max-w-[420px] text-body-sm wrap-anywhere text-neutral-700">{children}</p>}
      {onRetry && <Button className="mt-2" onClick={onRetry} variant="primary">Try again</Button>}
    </div>
  );
}
