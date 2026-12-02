import { clsx } from "clsx";
import { Check, LoaderCircle, X } from "lucide-react";
import type { ReactNode } from "react";

export interface Step {
  id: string;
  title: string;
  detail?: ReactNode;
  state: "done" | "current" | "failed" | "todo";
}

const markers = {
  done: "bg-success-700 text-white",
  current: "bg-brand-50 text-brand-700",
  failed: "bg-danger-700 text-white",
  todo: "border-2 border-neutral-200",
};
const titles = { done: "text-neutral-900", current: "text-neutral-900", failed: "text-danger-700", todo: "text-neutral-600" };
const spoken = { done: "done", current: "in progress", failed: "failed", todo: "not started" };

/**
 * Progress through a flow with several confirmations (saved, approved in the wallet, waiting for the network, recorded).
 * Every step has a shape as well as a colour, and its state is read out. Recovery actions go under it.
 */
export function Stepper({ steps, label }: { steps: Step[]; label: string }) {
  return (
    <ol aria-label={label} className="flex flex-col gap-3.5">
      {steps.map((step) => (
        <li aria-current={step.state === "current" || step.state === "failed" ? "step" : undefined} className="flex gap-3" key={step.id}>
          <span aria-hidden="true" className={clsx("flex size-6 shrink-0 items-center justify-center rounded-full", markers[step.state])}>
            {step.state === "done" && <Check className="size-3.5" strokeWidth={3} />}
            {step.state === "failed" && <X className="size-3.5" strokeWidth={3} />}
            {step.state === "current" && <LoaderCircle className="size-4 animate-spin" />}
          </span>
          <div className="min-w-0">
            <p className={clsx("text-body-sm/6 font-semibold", titles[step.state])}>{step.title}<span className="sr-only">, {spoken[step.state]}</span></p>
            {step.detail && <p className="text-code wrap-anywhere text-neutral-600">{step.detail}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}
