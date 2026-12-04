import { MARK_CROSSBAR, MARK_TICK, NAME_HORIZONTAL, NAME_STACKED, TAGLINE_STACKED } from "@/components/ui/logoPaths";
import { BRAND } from "@/lib/brand";

type LogoTone = "brand" | "reversed" | "white" | "ink";

const tones: Record<LogoTone, { mark: string; name: string; tagline: string; rule: string }> = {
  brand: { mark: "var(--charcoal)", name: "var(--charcoal)", tagline: "var(--brass-dark)", rule: "var(--brass)" },
  /** On charcoal. */
  reversed: { mark: "var(--brass-light)", name: "var(--paper)", tagline: "var(--brass-light)", rule: "var(--brass)" },
  /** One colour, on any dark surface that is not ours. */
  white: { mark: "#ffffff", name: "#ffffff", tagline: "#ffffff", rule: "#ffffff" },
  ink: { mark: "var(--neutral-900)", name: "var(--neutral-900)", tagline: "var(--neutral-900)", rule: "var(--neutral-900)" },
};

/**
 * The Testamur logo as inline SVG. Set its height (or width) with `className`; it always scales evenly.
 *
 * - `horizontal`: mark and name. At least 120 px wide.
 * - `stacked`: mark, name and "We testify", for formal places. Use `reversed` on charcoal.
 * - `mark`: the T alone. At least 20 px.
 * - `tile`: the app icon, down to 16 px. Ignores `tone`.
 *
 * Never recolour it (green, red and amber mean verdicts), rotate it, retype the name or add effects. Pass
 * `decorative` when a label next to it, or on the link around it, already names the product.
 */
export function Logo({ variant = "horizontal", tone = "brand", className, decorative = false }: {
  variant?: "horizontal" | "stacked" | "mark" | "tile";
  tone?: LogoTone;
  className?: string;
  decorative?: boolean;
}) {
  const colours = tones[tone];
  const label = decorative ? { "aria-hidden": true } : { role: "img", "aria-label": BRAND.name };

  if (variant === "tile") {
    return (
      <svg className={className} viewBox="0 0 48 48" {...label}>
        <rect fill="var(--charcoal)" height="48" rx="11" width="48" />
        <g transform="translate(24 23.5) scale(0.66) translate(-24 -26)"><Mark colour="var(--brass-light)" strokeWidth={5.5} /></g>
      </svg>
    );
  }
  if (variant === "mark") {
    return <svg className={className} viewBox="0 0 48 48" {...label}><Mark colour={colours.mark} /></svg>;
  }
  if (variant === "stacked") {
    return (
      <svg className={className} viewBox="0 0 700 282.7" {...label}>
        <g transform="translate(291.38 0) scale(2.4427)"><Mark colour={colours.mark} /></g>
        <path d={NAME_STACKED} fill={colours.name} transform="translate(0 214.4)" />
        <rect fill={colours.rule} height="2" width="210.9" x="0" y="269" />
        <path d={TAGLINE_STACKED} fill={colours.tagline} transform="translate(231.7 278.72)" />
        <rect fill={colours.rule} height="2" width="210.9" x="489.1" y="269" />
      </svg>
    );
  }
  return (
    <svg className={className} viewBox="0 0 855.3 127.3" {...label}>
      <g transform="scale(2.6521)"><Mark colour={colours.mark} /></g>
      <path d={NAME_HORIZONTAL} fill={colours.name} />
    </svg>
  );
}

function Mark({ colour, strokeWidth = 5 }: { colour: string; strokeWidth?: number }) {
  return (
    <>
      <path d={MARK_CROSSBAR} fill={colour} />
      <path d={MARK_TICK} fill="none" stroke={colour} strokeMiterlimit={10} strokeWidth={strokeWidth} />
    </>
  );
}
