import type { ReactNode } from "react";
import { Logo } from "@/components/ui/Logo";
import { formatDate, formatDateShort, formatMoment, formatMomentShort, formatNumber } from "@/lib/format";

/** A titled part of the style guide, with a note on when to use what it shows. */
export function Specimen({ id, title, note, children }: { id: string; title: string; note?: ReactNode; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex scroll-mt-6 flex-col gap-4 border-t border-neutral-100 pt-8">
      <div>
        <h2 className="font-serif text-h2" id={id}>{title}</h2>
        {note && <div className="mt-1 max-w-3xl text-body-sm text-neutral-600">{note}</div>}
      </div>
      {children}
    </section>
  );
}

const scales: { name: string; use: string; steps: string[] }[] = [
  { name: "neutral", use: "Text, borders, surfaces. Nothing lighter than 500 for text.", steps: ["25", "50", "100", "200", "300", "500", "600", "700", "900"] },
  { name: "brand", use: "Actions, links, focus, information.", steps: ["50", "100", "200", "300", "500", "600", "700", "800", "900"] },
  { name: "success", use: "Valid, Active, Confirmed.", steps: ["50", "100", "600", "700", "900"] },
  { name: "warning", use: "Pending, awaiting, caution.", steps: ["50", "100", "300", "600", "700", "900"] },
  { name: "danger", use: "Revoked, Failed. 900 is for Tampered.", steps: ["50", "100", "200", "600", "700", "900"] },
];

const publicAccents = [
  ["charcoal", "Header and hero of public pages, sidebar, primary buttons"], ["charcoal-800", "Hover, raised surfaces on charcoal"], ["paper", "Every page"], ["paper-2", "Alternate sections"], ["line", "Rules"],
  ["brass", "Rules, borders, guilloche. Never text."],
  ["brass-deep", "Large numerals on parchment, from 24 px"],
  ["brass-light", "Text on charcoal (8.5 : 1)"],
  ["brass-dark", "Small labels on parchment and white"],
  ["parchment", "Public page background"],
];

function Swatch({ token, caption }: { token: string; caption: string }) {
  return (
    <div className="min-w-0">
      <div className="h-12 rounded-md border border-neutral-900/10" style={{ background: `var(--${token})` }} />
      <p className="mt-1 text-caption wrap-anywhere text-neutral-600">{caption}</p>
    </div>
  );
}

const typeScale: { token: string; className: string; spec: string }[] = [
  { token: "display", className: "font-serif text-display", spec: "serif 36/44, 600" },
  { token: "page", className: "font-serif text-page", spec: "serif 32/40, 600: page titles in the app from 768 px" },
  { token: "h1", className: "font-serif text-h1", spec: "serif 28/36, 600" },
  { token: "h2", className: "font-serif text-h2", spec: "serif 22/30, 600" },
  { token: "h3", className: "text-h3", spec: "18/26, 600: serif for card titles, sans elsewhere" },
  { token: "body", className: "text-body", spec: "sans 16/24, 400" },
  { token: "body-sm", className: "text-body-sm", spec: "sans 14/20, 400: tables and dense forms" },
  { token: "caption", className: "text-caption", spec: "sans 12/16, 400" },
  { token: "code", className: "font-mono text-code", spec: "mono 13/20, 400: IDs, addresses, hashes" },
];

const layers = ["sticky 10", "sidebar 20", "dropdown 30", "drawer 40", "dialog 50", "toast 60", "tooltip 70"];

export function Foundations() {
  return (
    <>
      <Specimen id="logo" note="One component, inline SVG, no font loaded. Horizontal at least 120 px wide, the mark at least 20 px, the tile down to 16 px. White only on charcoal. Never recolour it: green, red and amber mean verdicts." title="Logo">
        <div className="grid items-center gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex h-28 items-center justify-center rounded-lg border border-neutral-100 bg-white"><Logo className="h-7 w-auto" /></div>
          <div className="flex h-28 items-center justify-center rounded-lg border border-neutral-100 bg-white"><Logo className="w-40" variant="stacked" /></div>
          <div className="flex h-28 items-center justify-center gap-5 rounded-lg border border-neutral-100 bg-white"><Logo className="size-10" variant="mark" /><Logo className="size-10" tone="ink" variant="mark" /><Logo className="size-10" variant="tile" /><Logo className="size-4" variant="tile" /></div>
          <div className="flex h-28 items-center justify-center rounded-lg bg-charcoal"><Logo className="h-7 w-auto" tone="reversed" /></div>
        </div>
      </Specimen>

      <Specimen id="colour" note="Colour is saved for meaning. Pair a -50 background with the -700 text of the same hue (at least 5.5 : 1). A status always has an icon and a word as well." title="Colour">
        <div className="flex flex-col gap-5">
          {scales.map((scale) => (
            <div className="grid gap-x-6 gap-y-2 md:grid-cols-[11rem_minmax(0,1fr)]" key={scale.name}>
              <div><p className="text-body-sm font-semibold">{scale.name}</p><p className="text-caption text-neutral-600">{scale.use}</p></div>
              <div className="grid grid-cols-5 gap-2 lg:grid-cols-9">{scale.steps.map((step) => <Swatch caption={step} key={step} token={`${scale.name}-${step}`} />)}</div>
            </div>
          ))}
          <div className="grid gap-x-6 gap-y-2 md:grid-cols-[11rem_minmax(0,1fr)]">
            <div><p className="text-body-sm font-semibold">Public accents</p><p className="text-caption text-neutral-600">Marketing pages, and the app sidebar. Never near a verification result.</p></div>
            <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">{publicAccents.map(([token, use]) => <Swatch caption={`${token}: ${use}`} key={token} token={token} />)}</div>
          </div>
        </div>
      </Specimen>

      <Specimen id="type" note="Source Serif 4 for titles of 18 px and more, Source Sans 3 for everything else, Source Code Pro for IDs." title="Type">
        <div className="divide-y divide-neutral-50 rounded-lg border border-neutral-100 bg-white px-5">
          {typeScale.map((row) => (
            <div className="grid items-baseline gap-x-6 gap-y-1 py-4 md:grid-cols-[16rem_minmax(0,1fr)]" key={row.token}>
              <span className="font-mono text-caption text-neutral-600">text-{row.token}<br />{row.spec}</span>
              <span className={row.className}>Check that a certificate is genuine</span>
            </div>
          ))}
        </div>
      </Specimen>

      <Specimen id="layout" title="Spacing, corners, depth, layers, motion">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-lg border border-neutral-100 bg-white p-5">
            <p className="eyebrow">Spacing: 8 px scale, 4 for tight gaps</p>
            <div className="mt-4 flex items-end gap-2">{[4, 8, 12, 16, 24, 32, 40, 48].map((size) => <span className="flex flex-col items-center gap-1 text-caption text-neutral-600" key={size}><span className="block bg-brand-200" style={{ width: size, height: size }} />{size}</span>)}</div>
          </div>
          <div className="rounded-lg border border-neutral-100 bg-white p-5">
            <p className="eyebrow">Corners</p>
            <div className="mt-4 grid grid-cols-2 gap-3 text-caption text-neutral-600">
              <span className="rounded-sm border border-neutral-300 p-3">sm 4: checkboxes</span><span className="rounded-md border border-neutral-300 p-3">md 6: controls</span>
              <span className="rounded-lg border border-neutral-300 p-3">lg 10: cards</span><span className="rounded-xl border border-neutral-300 p-3">xl 14: dialogs</span>
            </div>
          </div>
          <div className="rounded-lg border border-neutral-100 bg-white p-5">
            <p className="eyebrow">Depth</p>
            <div className="mt-4 grid grid-cols-3 gap-3 text-caption text-neutral-600"><span className="rounded-lg bg-white p-3 shadow-sm">sm buttons</span><span className="rounded-lg bg-white p-3 shadow-md">md menus</span><span className="rounded-lg bg-white p-3 shadow-lg">lg dialogs</span></div>
          </div>
          <div className="rounded-lg border border-neutral-100 bg-white p-5 text-body-sm"><p className="eyebrow">Layers</p><p className="mt-3 text-neutral-700">{layers.join(" · ")}</p><p className="mt-1 text-code text-neutral-600">Dialogs and drawers are native, so they sit above all of these.</p></div>
          <div className="rounded-lg border border-neutral-100 bg-white p-5 text-body-sm"><p className="eyebrow">Motion and focus</p><p className="mt-3 text-neutral-700">150 ms for colour, 200 ms for movement. Off under “reduce motion”.</p><p className="mt-2">Focus: <span className="rounded-md px-2 py-0.5 outline-2 outline-offset-2 outline-brand-600">2 px ring, 2 px offset</span></p></div>
          <div className="rounded-lg border border-neutral-100 bg-white p-5 text-body-sm">
            <p className="eyebrow">Dates and numbers (lib/format)</p>
            <ul className="mt-3 space-y-0.5 text-neutral-700">
              <li>{formatDate("2026-12-02T00:00:00Z")} · {formatDateShort("2026-12-02T00:00:00Z")}</li>
              <li>{formatMoment("2026-12-02T10:32:00Z")}</li>
              <li>{formatMomentShort("2026-12-02T10:32:00Z")} · {formatNumber(1284)}</li>
            </ul>
          </div>
        </div>
      </Specimen>
    </>
  );
}
