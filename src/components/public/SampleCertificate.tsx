/** Drawings of a certificate for the public pages. Decoration, with made-up names. Rendered on the server. */

// The colours of this imaginary university's certificate, not of the product.
const FRAME = "#7a1f3d";
const INK = "#2b1b12";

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

function QrDrawing({ x, y, size }: { x: number; y: number; size: number }) {
  return <path d={QR_PATH} fill={INK} fillRule="evenodd" transform={`translate(${x} ${y}) scale(${size / QR_SIZE})`} />;
}

/** The home page's certificate with the green seal of a valid result on it. */
export function SampleCertificate({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={className}>
      <svg className="h-auto w-full -rotate-3 overflow-visible" fontFamily="Georgia, serif" textAnchor="middle" viewBox="0 0 500 354">
        <rect fill="#000" fillOpacity="0.22" height="354" width="500" x="6" y="14" />
        <rect fill="var(--parchment)" height="354" width="500" />
        <path d="M17.5 17.5h465v319h-465z" fill="none" stroke={FRAME} strokeWidth="3" />
        <path d="M26.5 26.5h447v301h-447z" fill="none" stroke={FRAME} />
        <circle cx="250" cy="88" fill="none" r="20" stroke={FRAME} strokeWidth="2" />
        <path d="m250 77 2.9 7 7.6.6-5.8 4.9 1.8 7.4-6.5-4-6.5 4 1.8-7.4-5.8-4.9 7.6-.6z" fill={FRAME} />
        <text fill={FRAME} fontSize="21" letterSpacing="2.1" x="250" y="136">EXAMPLE UNIVERSITY</text>
        <text fill={INK} fontSize="11" x="250" y="158">This is to certify that</text>
        <text fill={INK} fontSize="23" fontStyle="italic" x="250" y="187">Aisha Ramdin</text>
        <text fill={INK} fontSize="11" x="250" y="208">has been awarded the degree of</text>
        <text fill={INK} fontSize="18" fontWeight="bold" x="250" y="234">Bachelor of Science (Honours)</text>
        <path d="M130 290h100M270 290h100" stroke={INK} />
        <QrDrawing size={50} x={44} y={260} />
        <g fontFamily="var(--font-source-sans), sans-serif" textAnchor="start" transform="translate(394 244) rotate(-12)">
          <circle fill="#fff" fillOpacity="0.94" r="98" stroke="var(--success-700)" strokeWidth="5" />
          <circle fill="none" r="58" stroke="var(--success-700)" strokeWidth="2" />
          <path d="M-77 0a77 77 0 1 1 154 0a77 77 0 1 1 -154 0" fill="none" id="seal-ring" />
          <text fill="var(--success-700)" fontSize="15" fontWeight="600"><textPath href="#seal-ring" textLength="478">VALID · MATCHES ITS PUBLIC RECORD · </textPath></text>
          <path d="m-25 1 17 17 34-36" fill="none" stroke="var(--success-700)" strokeLinecap="round" strokeLinejoin="round" strokeWidth="10" />
        </g>
      </svg>
    </div>
  );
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
