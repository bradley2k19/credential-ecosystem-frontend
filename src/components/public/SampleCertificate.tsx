/** Drawings of a certificate for the public pages. Decoration, with made-up names. Rendered on the server. */

// The colours of this imaginary university's certificate, not of the product.
export const SAMPLE_FRAME = "#7a1f3d";
export const SAMPLE_INK = "#2b1b12";
const FRAME = SAMPLE_FRAME;
const INK = SAMPLE_INK;

/** Something that looks like a QR code and is not one: the three corner squares, and modules from a fixed rule. */
const QR_SIZE = 25;
const QR_PATH = (() => {
  const inCorner = (x: number, y: number) => (x < 8 && y < 8) || (x > QR_SIZE - 9 && y < 8) || (x < 8 && y > QR_SIZE - 9);
  let path = [[0, 0], [QR_SIZE - 7, 0], [0, QR_SIZE - 7]].map(([x, y]) => `M${x} ${y}h7v7h-7zm1 1v5h5v-5zm1 1h3v3h-3z`).join("");
  for (let y = 0; y < QR_SIZE; y += 1) {
    for (let x = 0; x < QR_SIZE; x += 1) {
      if (!inCorner(x, y) && (x * 7 + y * 13 + ((x * y) % 5) * 3 + ((x ^ y) % 7)) % 9 < 4) path += `M${x} ${y}h1v1h-1z`;
    }
  }
  return path;
})();

export function QrDrawing({ x, y, size }: { x: number; y: number; size: number }) {
  return <path d={QR_PATH} fill={INK} fillRule="evenodd" transform={`translate(${x} ${y}) scale(${size / QR_SIZE})`} />;
}

/** The bottom of a certificate, with the ID beside the QR code marked. Real certificates print it exactly there. */
export function WhereTheIdIs({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={className}>
      <svg className="h-auto w-full" viewBox="0 0 520 330">
        <rect fill="var(--parchment)" height="299" stroke="var(--parchment-line)" width="519" x="0.5" y="0.5" />
        <path d="M19.500 1v279.500h481V1" fill="none" stroke={FRAME} strokeWidth="3" />
        <path d="M28.500 1v270.500h463V1" fill="none" stroke={FRAME} />
        <path d="M110 40h300v10H110zM150 64h220v10H150zM180 88h160v10H180z" fill="var(--parchment-line)" />
        <path d="M110 150h120M290 150h120" stroke={INK} />
        <QrDrawing size={84} x={388} y={172} />
        <rect fill="#fff" height="30" rx="5" stroke="var(--brass)" strokeWidth="2" width="322" x="54" y="208" />
        <text fill={INK} fontFamily="var(--font-source-code), monospace" fontSize="11.500" x="64" y="227">Certificate ID: 3f2b8c1e-5a6d-…-1c2d3e4f5a6b</text>
        <text fill={INK} fontFamily="var(--font-source-sans), sans-serif" fontSize="11.500" textAnchor="end" x="374" y="254">Verify at …/verify</text>
        <path d="M200 239v61" stroke="var(--brass)" strokeWidth="1.500" />
        <text fill="var(--brass-dark)" fontFamily="var(--font-source-sans), sans-serif" fontSize="15" fontWeight="600" textAnchor="middle" x="200" y="320">The certificate ID</text>
      </svg>
    </div>
  );
}
