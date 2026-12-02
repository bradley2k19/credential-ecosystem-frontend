import { clsx } from "clsx";
import { Check, CircleAlert, Info, Timer, TriangleAlert, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

type AlertTone = "info" | "success" | "warning" | "danger";

const tones: Record<AlertTone, { box: string; icon: string; Icon: LucideIcon }> = {
  info: { box: "border-brand-100 bg-brand-50 text-brand-900", icon: "text-brand-700", Icon: Info },
  success: { box: "border-success-100 bg-success-50 text-success-900", icon: "text-success-700", Icon: Check },
  warning: { box: "border-warning-100 bg-warning-50 text-warning-900", icon: "text-warning-700", Icon: TriangleAlert },
  danger: { box: "border-danger-100 bg-danger-50 text-danger-900", icon: "text-danger-700", Icon: CircleAlert },
};

/**
 * A message on the page. `live` says how it is announced when it appears: problems at once ("alert"), confirmations
 * politely ("status"), and standing notes not at all ("off"). `action` is a button or link on the right.
 */
export function Alert({ tone = "info", live, timer = false, action, className, children, ...data }: {
  tone?: AlertTone;
  live?: "alert" | "status" | "off";
  /** A waiting time (too many attempts). */
  timer?: boolean;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
  [data: `data-${string}`]: string | undefined;
}) {
  "use no memo"; // Its children are new on every render, so the compiler's cache would never hit; it only costs bytes.
  const { box, icon, Icon } = tones[tone];
  const announce = live ?? (tone === "danger" ? "alert" : tone === "success" ? "status" : "off");
  const ShownIcon = timer ? Timer : Icon;
  return (
    <div className={clsx("flex flex-wrap items-start gap-x-2.5 gap-y-2 rounded-lg border px-3.5 py-3 text-body-sm", box, className)} role={announce === "off" ? undefined : announce} {...data}>
      <ShownIcon aria-hidden="true" className={clsx("mt-px size-[18px] shrink-0", icon)} />
      <div className="min-w-0 flex-1 basis-40 wrap-anywhere">{children}</div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
