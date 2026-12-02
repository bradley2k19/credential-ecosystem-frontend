import { clsx } from "clsx";
import { ArrowRight, Ban, Check, Clock, OctagonAlert, ScanLine, Search, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { Guilloche } from "@/components/public/Guilloche";
import { HeroIdForm } from "@/components/public/HeroIdForm";
import { PublicFooter, PublicHeader } from "@/components/public/PublicChrome";
import { publicSerif } from "@/components/public/publicFonts";
import { QrScanButton } from "@/components/public/QrScanButton";
import { SampleCertificate } from "@/components/public/SampleCertificate";
import { buttonStyles } from "@/components/ui/Button";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Logo } from "@/components/ui/Logo";

const column = "public-column max-md:px-5";
const sectionTitle = "font-serif text-[clamp(32px,3.8vw,52px)]/[1.12] font-semibold";

const starts = [
  { href: "/register/institution", title: "We issue certificates", text: "Register an institution" },
  { href: "/register/employer", title: "We hire graduates", text: "Register as an employer" },
  { href: "/login", title: "I have an account", text: "Sign in" },
];

// The verdicts keep the icons and colours of the result page, so they are recognised there.
const answers = [
  { name: "Valid", text: "Genuine, unchanged and still in force.", Icon: ShieldCheck, card: "border-success-100 bg-success-50", badge: "rounded-full bg-success-700 text-white", title: "text-success-900", body: "text-neutral-700" },
  { name: "Revoked", text: "Withdrawn by the institution, with its reason.", Icon: Ban, card: "border-danger-100 bg-danger-50", badge: "rounded-full bg-danger-700 text-white", title: "text-danger-900", body: "text-neutral-700" },
  { name: "Tampered", text: "Changed after it was issued. Do not trust it.", Icon: OctagonAlert, card: "border-danger-900 bg-danger-900", badge: "rounded-lg bg-white text-danger-900", title: "text-white", body: "text-danger-100" },
  { name: "Not yet confirmed", text: "Just issued. Check again in a few minutes.", Icon: Clock, card: "border-warning-100 bg-warning-50", badge: "rounded-full bg-warning-700 text-white", title: "text-warning-900", body: "text-neutral-700" },
  { name: "Not found", text: "No certificate has that ID. Check for typos.", Icon: Search, card: "border-neutral-100 bg-neutral-50", badge: "rounded-full bg-neutral-600 text-white", title: "text-neutral-900", body: "text-neutral-700" },
];

const acts = [
  { numeral: "I", title: "The institution issues", text: "A vetted university designs its certificate, issues it, and signs a fingerprint of it into a public ledger with its own key." },
  { numeral: "II", title: "The graduate shares", text: "As a PDF, on paper or as a link. Every copy carries a QR code and a certificate ID that lead back here." },
  { numeral: "III", title: "Anyone checks", text: "We compare the certificate with its public fingerprint. Change a single letter and the check says so." },
];

const audiences = [
  {
    eyebrow: "For institutions",
    title: "Issue certificates the world can check.",
    points: ["Design certificates in your own style, seal and signatures.", "Revoke or correct one in minutes; verifiers see it straight away.", "See every time one of your certificates is checked."],
    action: { href: "/register/institution", label: "Register your institution" },
    onNavy: true,
  },
  {
    eyebrow: "For employers",
    title: "Check a hundred graduates at once.",
    points: ["Paste up to 100 IDs or upload a file.", "Download the results for your hiring file.", "Keep a dated record of the certificates you check. Free."],
    action: { href: "/register/employer", label: "Register as an employer" },
    onNavy: false,
  },
];

export default function HomePage() {
  return (
    <div className={clsx(publicSerif.variable, "flex min-h-dvh flex-col bg-parchment")}>
      <PublicHeader />
      <main>
        <section aria-labelledby="hero-title" className="relative overflow-hidden bg-navy text-white on-navy">
          <Guilloche className="absolute -top-[190px] -right-[300px] size-[600px] max-w-none md:-top-[260px] md:-right-[620px] md:size-[1100px] lg:-right-[330px]" opacity={0.45} />
          <div className={clsx(column, "relative flex items-center gap-14 pt-7 pb-10 md:pt-16 md:pb-20 lg:pt-[104px] lg:pb-32")}>
            <div className="flex min-w-0 flex-[1.25] flex-col gap-5 md:gap-7">
              <p className="flex items-center gap-3.5 eyebrow-public text-brass-light"><span aria-hidden="true" className="h-px w-11 bg-brass max-md:hidden" /><span><span className="max-md:hidden">Testamur · </span>Latin for “we testify”</span></p>
              <h1 className="font-serif text-[clamp(44px,6.2vw,84px)]/[1.06] font-semibold tracking-[-0.015em]" id="hero-title">Proof you can check <span className="text-brass-light">yourself.</span></h1>
              <p className="max-w-[580px] text-[17px]/[25px] text-brand-100 md:text-[21px]/8">
                <span className="md:hidden">Matched against a public record nobody can quietly change.</span>
                <span className="max-md:hidden">Every certificate issued here is matched against a public record that nobody can quietly change, not even the university that issued it.</span>
              </p>
              {/* Phones: the camera first, then /verify for typing. From 768 px: a field for the ID. */}
              <div className="flex flex-col gap-3.5 md:hidden">
                <QrScanButton className={buttonStyles({ size: "xl", variant: "onNavy" })}><ScanLine aria-hidden="true" className="size-5" />Scan the QR code</QrScanButton>
                <ButtonLink href="/verify" size="xl" variant="onNavyOutline">Type the certificate ID</ButtonLink>
              </div>
              <div className="flex max-w-[620px] flex-col gap-3.5 max-md:hidden">
                <HeroIdForm><button className={buttonStyles({ size: "xl", variant: "navy" })} type="submit">Verify<ArrowRight aria-hidden="true" className="size-[18px]" /></button></HeroIdForm>
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[15px]/6 text-brand-100">
                  <QrScanButton className="inline-flex items-center gap-2 rounded-sm font-semibold text-white underline decoration-brass underline-offset-4 hover:decoration-white"><ScanLine aria-hidden="true" className="size-[18px] text-brass-light" />Scan the QR code instead</QrScanButton>
                  <span>Free · No account · Instant</span>
                </div>
              </div>
            </div>
            <SampleCertificate className="hidden min-w-0 flex-1 px-2 lg:block" />
          </div>
        </section>

        {/* Phones: the ways in come straight after the hero, and replace the two panels further down. */}
        <nav aria-label="Get started" className={clsx(column, "pt-7 pb-10 md:hidden")}>
          <p className="mb-3 eyebrow-public text-brass-dark">Get started</p>
          <ul className="border-t-2 border-neutral-900">
            {starts.map((start) => (
              <li className="border-b border-parchment-line" key={start.href}>
                <Link className="flex items-center gap-3 rounded-sm py-[18px]" href={start.href}>
                  <span className="flex-1"><span className="block font-serif text-[22px]/7 font-semibold">{start.title}</span><span className="text-[15px]/[22px] text-neutral-600">{start.text}</span></span>
                  <ArrowRight aria-hidden="true" className="size-5 shrink-0" />
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <section aria-labelledby="answers-title" className="border-b border-parchment-line bg-white max-md:border-t">
          <div className={clsx(column, "flex flex-col gap-7 py-14 md:gap-11 md:py-24")}>
            <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
              <h2 className={clsx(sectionTitle, "max-w-[680px]")} id="answers-title">A few seconds. One of five plain answers.</h2>
              <p className="max-w-[400px] text-[18px]/7 text-neutral-700">No blockchain knowledge needed. Each answer says what it means and what to do next.</p>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2 md:gap-4 lg:grid-cols-5">
              {answers.map(({ name, text, Icon, card, badge, title, body }) => (
                <li className={clsx("flex gap-4 rounded-xl border p-4 sm:flex-col sm:gap-3.5 sm:p-[22px] sm:max-lg:last:col-span-2 lg:min-h-[200px]", card)} key={name}>
                  <span className={clsx("flex size-12 shrink-0 items-center justify-center", badge)}><Icon aria-hidden="true" className="size-[26px]" /></span>
                  <div className="flex flex-col gap-1 sm:gap-3.5">
                    <h3 className={clsx("font-serif text-[22px]/7 font-semibold sm:text-[24px]/[30px]", title)}>{name}</h3>
                    <p className={clsx("text-body", body)}>{text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section aria-labelledby="acts-title" className="scroll-mt-4" id="how-it-works">
          <div className={clsx(column, "flex flex-col gap-9 py-14 md:gap-13 md:py-[104px]")}>
            <div>
              <p className="eyebrow-public text-brass-dark">How it works</p>
              <h2 className={clsx(sectionTitle, "mt-3.5")} id="acts-title">A certificate in three acts.</h2>
            </div>
            <ol className="grid gap-10 md:grid-cols-3">
              {acts.map((act) => (
                <li className="flex flex-col gap-3.5 border-t-2 border-neutral-900 pt-5" key={act.numeral}>
                  <span aria-hidden="true" className="font-serif text-[72px]/[0.9] font-semibold text-brass lg:text-[96px]/[0.9]">{act.numeral}</span>
                  <h3 className="font-serif text-[28px]/[34px] font-semibold">{act.title}</h3>
                  <p className="text-[18px]/7 text-neutral-700">{act.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <div className="hidden scroll-mt-4 md:flex" id="register">
          {audiences.map(({ eyebrow, title, points, action, onNavy }) => (
            <section aria-label={eyebrow} className={clsx("relative flex flex-1 flex-col items-start gap-[22px] overflow-hidden px-8 py-24 lg:px-16", onNavy ? "bg-navy text-white on-navy" : "border-t border-parchment-line bg-white")} key={eyebrow}>
              {onNavy && <Guilloche className="absolute -right-[200px] -bottom-[220px] size-[520px] max-w-none" opacity={0.3} />}
              <p className={clsx("relative eyebrow-public", onNavy ? "text-brass-light" : "text-brass-dark")}>{eyebrow}</p>
              <h2 className="relative max-w-[460px] font-serif text-[clamp(32px,3.3vw,46px)]/[1.13] font-semibold">{title}</h2>
              <ul className={clsx("relative mb-3 flex flex-col gap-3 text-[18px]/[26px]", onNavy ? "text-brand-100" : "text-neutral-700")}>
                {points.map((point) => <li className="flex gap-3" key={point}><Check aria-hidden="true" className={clsx("mt-[3px] size-5 shrink-0", onNavy ? "text-brass-light" : "text-brand-700")} strokeWidth={2.5} />{point}</li>)}
              </ul>
              <ButtonLink className="relative mt-auto" href={action.href} size="xl" variant={onNavy ? "onNavy" : "navy"}>{action.label}<ArrowRight aria-hidden="true" className="size-[18px]" /></ButtonLink>
            </section>
          ))}
        </div>

        <section aria-label="Testamur, we testify" className="relative flex justify-center overflow-hidden px-5 py-20 md:py-[120px]">
          <Guilloche className="absolute top-1/2 left-1/2 size-[560px] max-w-none -translate-x-1/2 -translate-y-1/2 md:size-[760px]" />
          <div className="relative bg-parchment px-8 py-8 md:px-14 md:py-10"><Logo className="w-[240px] md:w-[420px]" variant="stacked" /></div>
        </section>
      </main>
      <PublicFooter className="mt-auto" />
    </div>
  );
}
