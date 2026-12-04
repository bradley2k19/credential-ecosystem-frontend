import { clsx } from "clsx";
import { formatNumber } from "@/lib/format";

/** One choice out of a few, always visible: "Pending 3 · Approved · All". One line on phones, which scrolls sideways. */
export function FilterChips<Value extends string>({ label, options, value, onChange, className }: {
  label: string;
  options: { value: Value; label: string; count?: number }[];
  value: Value;
  onChange: (value: Value) => void;
  className?: string;
}) {
  return (
    <div aria-label={label} className={clsx("no-scrollbar relative -mx-1 flex gap-2 overflow-x-auto px-1 py-1 md:flex-wrap", className)} role="group">
      {options.map((option) => (
        <button
          aria-pressed={value === option.value}
          className={clsx("min-h-9 shrink-0 rounded-full border px-3.5 text-body-sm whitespace-nowrap max-md:min-h-11", value === option.value ? "border-charcoal bg-charcoal font-semibold text-white" : "border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-50")}
          key={option.value}
          onClick={() => onChange(option.value)}
          type="button"
        >
          {option.label}{option.count !== undefined && <span className={clsx("ml-1.5 tabular-nums", value !== option.value && "text-neutral-600")}>{formatNumber(option.count)}</span>}
        </button>
      ))}
    </div>
  );
}
