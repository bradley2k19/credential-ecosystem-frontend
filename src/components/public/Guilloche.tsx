/** One ring of the pattern: `count` ellipses, each turned a little further, drawn as a single path. */
function ring(rx: number, ry: number, count: number) {
  return Array.from({ length: count }, (_, index) => {
    const degrees = (180 / count) * index;
    const angle = (degrees * Math.PI) / 180;
    const x = Math.round(Math.cos(angle) * rx * 10) / 10;
    const y = Math.round(Math.sin(angle) * rx * 10) / 10;
    const arc = `A${rx} ${ry} ${Math.round(degrees * 10) / 10} 1 0`;
    return `M${x} ${y}${arc} ${-x} ${-y}${arc} ${x} ${y}`;
  }).join("");
}

const PATTERN = ring(470, 150, 44) + ring(380, 120, 36) + ring(290, 96, 30) + ring(190, 70, 24);

/**
 * The fine looping lines of a printed certificate, in brass on charcoal or parchment. Public marketing pages only, never near a
 * verification result. It is static inline SVG: no animation, filter or blend mode. Rendered on the server.
 */
export function Guilloche({ className, opacity = 0.35 }: { className?: string; opacity?: number }) {
  return (
    <svg aria-hidden="true" className={className} fill="none" stroke="var(--brass)" strokeOpacity={opacity} strokeWidth="0.7" viewBox="-500 -500 1000 1000">
      <circle r="486" strokeWidth="1.1" />
      <circle r="476" />
      <path d={PATTERN} />
    </svg>
  );
}
