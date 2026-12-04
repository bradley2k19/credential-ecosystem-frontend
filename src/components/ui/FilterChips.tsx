import { clsx } from "clsx";
import { formatNumber } from "@/lib/format";

/** One choice out of a few, always visible: "Pending 3 · Approved · All". They wrap: none is ever beyond the edge. */
export function FilterChips<Value extends string>({ label, options, value, onChange, className }: {
  label: string;
  options: { value: Value; label: string; count?: number }[];
  value: Value;
  onChange: (value: Value) => void;
  className?: string;
}) {
  return (
    <div aria-label={label} className={clsx("flex flex-wrap gap-2 py-1", className)} role="group">
      {options.map((option) => (
        <button
          aria-pressed={value === option.value}
          className={clsx("min-h-9 rounded-full border px-3.5 text-body-sm max-md:min-h-11", value === option.value ? "border-charcoal bg-charcoal font-semibold text-white" : "border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-50")}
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
