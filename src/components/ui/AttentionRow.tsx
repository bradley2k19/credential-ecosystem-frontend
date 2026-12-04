import { clsx } from "clsx";
import type { CSSProperties, ReactNode } from "react";

const tones = { danger: "text-danger-700", warning: "text-warning-700", good: "text-success-700", neutral: "text-neutral-600" };

/** A row of "what needs you": one word on the left, what it is about, and the one action on the right. Put it in an `<ol>`. */
export function AttentionRow({ tag, tone = "warning", title, children, action, row = 0, className, ...data }: {
  /** The word that says what to do ("Retry", "Reply", "Switch"), or a status pill. */
  tag: ReactNode;
  tone?: keyof typeof tones;
  title: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  /** Its place in the list, for the fade-in. */
  row?: number;
  className?: string;
  [data: `data-${string}`]: string;
}) {
  return (
    <li className={clsx("row-in grid items-start gap-x-6 gap-y-3 border-t border-line py-5 md:grid-cols-[110px_minmax(0,1fr)_auto]", className)} style={{ "--row": row } as CSSProperties} {...data}>
      {typeof tag === "string" ? <p className={clsx("mono-label md:pt-1.5", tones[tone])}>{tag}</p> : <div className="md:pt-0.5">{tag}</div>}
      <div className="min-w-0">
        <h3 className="text-[20px]/7 font-semibold wrap-anywhere">{title}</h3>
        {children && <div className="mt-0.5 max-w-[640px] text-body wrap-anywhere text-neutral-700">{children}</div>}
      </div>
      {action && <div className="flex max-md:*:flex-1 md:justify-end">{action}</div>}
    </li>
  );
}

/** The same row while its contents are read. */
export function AttentionRowSkeleton() {
  return (
    <li aria-hidden="true" className="grid gap-x-6 gap-y-3 border-t border-line py-6 md:grid-cols-[110px_minmax(0,1fr)_auto]">
      <span className="block h-3 w-14 animate-pulse rounded-sm bg-neutral-100" />
      <span className="flex flex-col gap-3"><span className="block h-5 w-3/5 animate-pulse rounded-sm bg-neutral-100" /><span className="block h-3.5 w-4/5 animate-pulse rounded-sm bg-neutral-100" /></span>
      <span className="block h-11 w-36 animate-pulse rounded-sm bg-neutral-100 max-md:hidden" />
    </li>
  );
}
