import { clsx } from "clsx";
import type { Metadata } from "next";
import Link from "next/link";
import { Guilloche } from "@/components/public/Guilloche";
import { PublicFooter, PublicHeader } from "@/components/public/PublicChrome";
import { publicSerif } from "@/components/public/publicFonts";
import { WhereTheIdIs } from "@/components/public/SampleCertificate";
import { VerifyEntryForm } from "@/components/public/VerifyEntryForm";

export const metadata: Metadata = { title: "Verify a certificate" };

const places = [
  { title: "Look next to the QR code", text: "The ID is printed beside it or under it, at the bottom of the certificate." },
  { title: "It has 36 characters", text: "Letters, numbers and hyphens, like 3f2b8c1e-5a6d-4e7f-9a0b-1c2d3e4f5a6b. Capitals or lower case both work." },
  { title: "Only have a photo?", text: "Use a photo of the QR code and we read it for you. It stays on your device." },
];

/** Where a check starts. The result page behind it has its own calm frame: nothing there may compete with a verdict. */
export default function VerifyPage() {
  return (
    <div className={clsx(publicSerif.variable, "flex min-h-dvh flex-col bg-parchment")}>
      <PublicHeader current="verify" />
      <main className="flex-1">
        <div className="relative overflow-hidden bg-charcoal text-white on-charcoal">
          <Guilloche className="absolute -top-[260px] left-1/2 size-[560px] max-w-none -translate-x-1/2 md:-top-[300px] md:size-[900px]" opacity={0.4} />
          <div className="relative mx-auto flex max-w-[880px] flex-col items-center gap-2.5 px-5 pt-8 pb-24 text-center md:gap-[18px] md:px-8 md:pt-[88px] md:pb-[150px]">
            <p className="eyebrow-public text-brass-light">Free · No account<span className="max-md:hidden"> · Instant</span></p>
            <h1 className="font-serif text-[clamp(36px,5.4vw,72px)]/[1.06] font-semibold tracking-[-0.01em]">Verify a certificate.</h1>
            <p className="max-w-[560px] text-[20px]/[30px] text-brand-100 max-md:hidden">Type its ID or scan its QR code. You will know in seconds whether it is genuine.</p>
          </div>
        </div>
        <div className="relative mx-auto -mt-[70px] max-w-[820px] px-4 md:-mt-[104px] md:px-8"><VerifyEntryForm /></div>

        <section aria-labelledby="where-title" className="mx-auto flex max-w-[1080px] flex-col items-center gap-9 px-5 py-12 md:px-8 md:py-[88px] lg:flex-row lg:gap-14">
          <WhereTheIdIs className="w-full max-w-[520px] lg:flex-1" />
          <div className="w-full min-w-0 max-lg:max-w-[620px] lg:flex-1">
            <h2 className="mb-4 font-serif text-[clamp(28px,3vw,40px)]/[1.15] font-semibold" id="where-title">Where to find the ID</h2>
            <ol>
              {places.map((place, index) => (
                <li className="grid grid-cols-[44px_minmax(0,1fr)] gap-3.5 border-t border-parchment-line py-[18px]" key={place.title}>
                  <span aria-hidden="true" className="font-serif text-[30px]/none font-semibold text-brass-deep">{["i", "ii", "iii"][index]}</span>
                  <div><h3 className="text-h3">{place.title}</h3><p className="mt-1 text-body wrap-anywhere text-neutral-700">{place.text}</p></div>
                </li>
              ))}
            </ol>
            <p className="mt-3 text-[15px]/[23px] text-neutral-600">Checking many certificates for hiring? <Link className="text-link rounded-sm font-semibold" href="/register/employer">Register as an employer</Link> to check up to 100 at once.</p>
          </div>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
