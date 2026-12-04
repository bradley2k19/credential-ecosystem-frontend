import { clsx } from "clsx";
import type { ComponentPropsWithoutRef, CSSProperties, ReactNode } from "react";
import { formatNumber } from "@/lib/format";

/**
 * A part of a page. A 2 px charcoal rule opens it and its contents sit on the paper: no box, no side padding. White boxes are
 * only for certificates, alerts and dialogs.
 */
export function Block({ className, as: Element = "section", ...props }: ComponentPropsWithoutRef<"section"> & { as?: "section" | "div" | "article" }) {
  return <Element className={clsx("min-w-0 border-t-2 border-charcoal", className)} {...props} />;
}

/** The label of a block, an optional sentence, and something on the right. */
export function BlockHeader({ title, id, description, aside, className, as: Heading = "h2" }: {
  title: ReactNode;
  id?: string;
  description?: ReactNode;
  aside?: ReactNode;
  className?: string;
  as?: "h2" | "h3";
}) {
  return (
    <div className={clsx("flex flex-wrap items-start justify-between gap-x-6 gap-y-2 pt-4 pb-4", className)}>
      <div className="min-w-0">
        <Heading className="mono-label text-brass-dark" id={id}>{title}</Heading>
        {description && <div className="mt-2 max-w-[680px] text-[15px]/[23px] text-neutral-700">{description}</div>}
      </div>
      {aside && <div className="shrink-0 text-[15px]/[22px]">{aside}</div>}
    </div>
  );
}

/** Key figures side by side, with a thin rule between them. Two in a row on phones. */
export function Figures({ className, ...props }: ComponentPropsWithoutRef<"div">) {
  return <div className={clsx("grid grid-cols-2 gap-y-7 border-t-2 border-charcoal pt-5 lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none", className)} {...props} />;
}

/** One key figure. Whole numbers below 1,000 count up once; `hint` is a short line or a link under it. */
export function Figure({ label, value, hint, tone = "default", loading = false }: {
  label: string;
  value: number | string;
  hint?: ReactNode;
  tone?: "default" | "danger";
  loading?: boolean;
}) {
  const counts = typeof value === "number" && Number.isInteger(value) && value > 0 && value < 1000;
  return (
    <div aria-busy={loading || undefined} className="min-w-0 border-line max-lg:odd:not-last:border-r max-lg:odd:pr-4 max-lg:even:pl-4 lg:px-6 lg:first:pl-0 lg:last:pr-0 lg:not-last:border-r">
      <p className="mono-label text-brass-dark">{label}</p>
      {loading ? (
        <span aria-hidden="true" className="my-2.5 block h-9 w-24 animate-pulse rounded-sm bg-neutral-100" />
      ) : (
        <p className={clsx("display-heavy text-[44px]/[1.1] tabular-nums lg:text-figure", tone === "danger" && "text-danger-700", !counts && "row-in")}>
          {counts ? <span className="count-up" style={{ "--to": value } as CSSProperties}><span className="sr-only">{value}</span></span> : typeof value === "number" ? formatNumber(value) : value}
        </p>
      )}
      {hint && !loading && <p className="mt-0.5 text-body-sm text-neutral-600">{hint}</p>}
    </div>
  );
}

/** Label and value pairs as ruled rows. A screen reader hears "Label: value". */
export function KeyValueList({ items, className, size = "md" }: { items: { label: string; value: ReactNode; mono?: boolean }[]; className?: string; size?: "sm" | "md" }) {
  return (
    <dl className={clsx("border-b border-line", className)}>
      {items.map((item) => (
        <div className={clsx("grid gap-x-4 gap-y-0.5 border-t border-line", size === "sm" ? "grid-cols-[8.75rem_minmax(0,1fr)] py-2.5" : "py-3 sm:grid-cols-[9.5rem_minmax(0,1fr)]")} key={item.label}>
          <dt className="mono-label pt-1 wrap-anywhere text-brass-dark">{item.label}<span className="sr-only">: </span></dt>
          <dd className={clsx("wrap-anywhere", item.mono ? "font-mono text-[15px]/6" : size === "sm" ? "text-[15px]/6 font-semibold" : "text-[17px]/6 font-semibold")}>{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** A remark beside the work: what something means, or why it is so. */
export function Aside({ className, children }: { className?: string; children: ReactNode }) {
  return <p className={clsx("max-w-[760px] border-l-[3px] border-brass pl-3.5 text-[15px]/[23px] text-neutral-700", className)}>{children}</p>;
}
