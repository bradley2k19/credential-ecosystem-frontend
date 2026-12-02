import { clsx } from "clsx";
import type { ComponentPropsWithoutRef, ReactNode } from "react";

/** A white surface with a thin border. Add padding with `className`, or let a table go edge to edge. */
export function Card({ className, as: Element = "section", ...props }: ComponentPropsWithoutRef<"section"> & { as?: "section" | "div" | "article" }) {
  return <Element className={clsx("min-w-0 rounded-lg border border-neutral-100 bg-white", className)} {...props} />;
}

/** The title row of a card: serif title, optional description, and something on the right. */
export function CardHeader({ title, id, description, aside, className, divider = false }: {
  title: ReactNode;
  id?: string;
  description?: ReactNode;
  aside?: ReactNode;
  className?: string;
  divider?: boolean;
}) {
  return (
    <div className={clsx("flex flex-wrap items-start justify-between gap-x-4 gap-y-2 px-6 pt-5 max-md:px-4", divider ? "border-b border-neutral-100 pb-5" : "pb-3", className)}>
      <div className="min-w-0">
        <h2 className="font-serif text-h3" id={id}>{title}</h2>
        {description && <div className="mt-1 text-body-sm text-neutral-600">{description}</div>}
      </div>
      {aside && <div className="shrink-0 text-body-sm">{aside}</div>}
    </div>
  );
}

/** The top of every signed-in page: title, one sentence, and the page's main action on the right. */
export function PageHeader({ title, description, actions }: { title: ReactNode; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="max-w-3xl min-w-0">
        <h1 className="font-serif text-h1 wrap-anywhere md:text-page">{title}</h1>
        {description && <p className="mt-1 text-body text-neutral-600">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-3 max-md:w-full max-md:*:flex-1">{actions}</div>}
    </div>
  );
}

/** One number with its label. `hint` is a short line or a link under it. */
export function StatCard({ label, value, hint, tone = "default", loading = false }: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  tone?: "default" | "danger";
  loading?: boolean;
}) {
  return (
    <Card aria-busy={loading || undefined} as="div" className="flex flex-col gap-1 px-5 py-4 max-md:px-4">
      <p className="text-code text-neutral-600">{label}</p>
      {loading
        ? <span aria-hidden="true" className="my-1 block h-7 w-20 animate-pulse rounded-sm bg-neutral-100" />
        : <p className={clsx("text-h1 tabular-nums", tone === "danger" && "text-danger-700")}>{value}</p>}
      {hint && !loading && <p className="text-code text-neutral-600">{hint}</p>}
    </Card>
  );
}

/** Label and value pairs. Values are bold; the label is only there to find them. */
export function KeyValueList({ items, className }: { items: { label: string; value: ReactNode; mono?: boolean }[]; className?: string }) {
  return (
    <dl className={clsx("flex flex-col gap-3 text-body-sm", className)}>
      {items.map((item) => (
        <div className="grid grid-cols-[6.75rem_minmax(0,1fr)] gap-x-3 sm:grid-cols-[8rem_minmax(0,1fr)] sm:gap-x-4" key={item.label}>
          <dt className="text-neutral-600">{item.label}</dt>
          <dd className={clsx("wrap-anywhere", item.mono ? "font-mono text-code" : "font-semibold")}>{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
