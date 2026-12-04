import { clsx } from "clsx";
import type { CSSProperties } from "react";
import { QrDrawing, SAMPLE_FRAME as FRAME, SAMPLE_INK as INK } from "@/components/public/SampleCertificate";
import motion from "./display.module.css";

// What each part of a certificate is for. `side` is where the note hangs; `at` is the point, in % of the sheet.
const notes = [
  { letter: "A", text: "Seal · who issued it", side: "left", at: "right-[54%] top-[25%] -translate-y-1/2", line: "h-[1.5px] w-[150px] origin-right bg-charcoal", wait: 700 },
  { letter: "B", text: "Name, award · fingerprinted", side: "right", at: "-right-6 top-[47%] -translate-y-1/2", line: "h-[1.5px] w-[52px] origin-left bg-charcoal", wait: 950 },
  { letter: "C", text: "Signatures · authorised", side: "left", at: "right-[70%] top-[84%] -translate-y-1/2", line: "h-[1.5px] w-[60px] origin-right bg-charcoal", wait: 1200 },
  { letter: "D", text: "QR + ID · opens the check", side: "down", at: "right-0 top-[82%] flex-col items-end", line: "mr-[67px] h-11 w-[1.5px] origin-top bg-brass", wait: 1450 },
] as const;

/** The sample certificate of the home page's hero, with notes on its parts from 1280 px. Decoration. Rendered on the server. */
export function HeroCertificate({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={clsx("relative", className)}>
      <div className={motion.sheet}>
        <svg className="h-auto w-full -rotate-3 bg-white p-3.5 shadow-lg" fontFamily="Georgia, serif" textAnchor="middle" viewBox="0 0 500 354">
          <rect fill="#fffdf7" height="354" width="500" />
          <path d="M9.500 9.500h481v335h-481z" fill="none" stroke={FRAME} strokeWidth="2" />
          <path d="M15.500 15.500h469v323h-469z" fill="none" stroke={FRAME} />
          <circle cx="250" cy="90" fill="none" r="18" stroke={FRAME} strokeWidth="2" />
          <path d="m250 80 2.700 6.500 7 .6-5.300 4.500 1.600 6.800-6-3.700-6 3.700 1.600-6.800-5.300-4.500 7-.6z" fill={FRAME} />
          <text fill={FRAME} fontSize="20" letterSpacing="2" x="250" y="134">EXAMPLE UNIVERSITY</text>
          <text fill={INK} fontSize="10" x="250" y="154">This is to certify that</text>
          <text fill={INK} fontSize="22" fontStyle="italic" x="250" y="181">Aisha Ramdin</text>
          <text fill={INK} fontSize="10" x="250" y="200">has been awarded the degree of</text>
          <text fill={INK} fontSize="17" fontWeight="bold" x="250" y="223">Bachelor of Science (Honours)</text>
          <text fill={INK} fontSize="10" x="250" y="241">in Computer Science</text>
          <path d="M110 298h100M290 298h100" stroke={INK} />
          <text fill={INK} fontSize="8" x="160" y="310">Registrar</text>
          <text fill={INK} fontSize="8" x="340" y="310">Vice-Chancellor</text>
          <QrDrawing size={42} x={428} y={282} />
        </svg>
      </div>
      {notes.map((note) => {
        const text = <span className={clsx("border-[1.5px] border-paper bg-paper px-3 py-2 font-mono text-code text-charcoal", note.side === "right" ? "w-[176px]" : "whitespace-nowrap", motion.fade)} style={{ "--wait": `${note.wait + 400}ms` } as CSSProperties}><b className="mr-1.5 text-brass-dark">[{note.letter}]</b>{note.text}</span>;
        const line = <span className={clsx("shrink-0", note.line, motion.draw)} style={{ "--wait": `${note.wait + 100}ms` } as CSSProperties} />;
        const dot = <span className={clsx("size-[9px] shrink-0 rounded-full bg-charcoal ring-2 ring-paper", note.side === "down" && "mr-[63px]", motion.pin)} style={{ "--wait": `${note.wait}ms` } as CSSProperties} />;
        return <span className={clsx("absolute hidden items-center xl:flex", note.at)} key={note.letter}>{note.side === "left" ? <>{text}{line}{dot}</> : <>{dot}{line}{text}</>}</span>;
      })}
    </div>
  );
}
