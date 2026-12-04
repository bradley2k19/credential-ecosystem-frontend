import { clsx } from "clsx";
import { ArrowRight, Ban, Check, Clock, OctagonAlert, ScanLine, Search } from "lucide-react";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { displayFonts } from "@/components/public/displayFonts";
import motion from "@/components/public/display.module.css";
import { Guilloche } from "@/components/public/Guilloche";
import { HeroCertificate } from "@/components/public/HeroCertificate";
import { HeroIdForm } from "@/components/public/HeroIdForm";
import { PublicFooter, PublicHeader } from "@/components/public/PublicChrome";
import { QrScanButton } from "@/components/public/QrScanButton";
import { buttonStyles } from "@/components/ui/Button";
import { ButtonLink } from "@/components/ui/ButtonLink";

const heading = clsx(motion.heavy, "text-[clamp(44px,6.1vw,88px)]/[1]");
const stepTitle = clsx(motion.heavy, "text-[28px]/[1.1] md:text-[36px]/[1.1]");
const lead = "text-[17px]/[26px] text-neutral-700 md:text-[18px]/[27px]";
const sectionLabel = clsx(motion.label, motion.typed, "text-brass-dark");
const brassLink = "font-semibold underline decoration-brass decoration-2 underline-offset-[5px] hover:decoration-[3px]";
const section = "display-column py-14 md:pt-[72px] md:pb-[88px]";

const facts = ["A public record no one can edit", "Five plain answers", "Free to check", "No account needed", "Up to 100 at once for employers", "Withdrawals show straight away", "Made in Mauritius"];

const starts = [
  { href: "/register/institution", title: "We issue certificates", text: "Register an institution" },
  { href: "/register/employer", title: "We hire graduates", text: "Register as an employer" },
  { href: "/login", title: "I have an account", text: "Sign in" },
];

const steps = [
  { title: "The university issues it.", text: "A vetted university designs the certificate, issues it to the graduate, and signs its fingerprint into a public ledger with its own key.", place: "Registry office, Réduit" },
  { title: "The graduate shares it.", text: "As a PDF, on paper, or as a link. Every copy carries a QR code and an ID that lead back to the record.", place: "Anywhere" },
  { title: "Anyone checks it.", text: "We recompute the fingerprint and compare it with the public one. One changed letter and the two no longer match.", place: "An office in Ebène, a consulate, a phone" },
];

// The verdicts keep the icons and colours of the result page, so they are recognised there.
const answers = [
  { name: "Valid", text: "Genuine, unchanged, in force.", Icon: Check, card: "border-success-100 bg-success-50", title: "text-success-700", body: "text-neutral-700" },
  { name: "Revoked", text: "Withdrawn by the university, with its reason.", Icon: Ban, card: "border-danger-100 bg-danger-50", title: "text-danger-700", body: "text-neutral-700" },
  { name: "Tampered", text: "Changed after issue. Do not trust it.", Icon: OctagonAlert, card: "border-danger-900 bg-danger-900", title: "text-white", body: "text-danger-100" },
  { name: "Not yet confirmed", text: "Just issued; check again shortly.", Icon: Clock, card: "border-warning-100 bg-warning-50", title: "text-warning-700", body: "text-neutral-700" },
  { name: "Not found", text: "No certificate carries that ID.", Icon: Search, card: "border-neutral-100 bg-paper-2", title: "text-neutral-700", body: "text-neutral-700" },
];

const people = [
  { role: "The registrar", quote: "We used to answer verification emails all week. Now a recruiter can check a degree without writing to us at all.", name: "Dr Anjali Ramsurrun", detail: "Registrar, Example University", href: "/register/institution", action: "Register your institution" },
  { role: "The graduate", quote: "I put the link in my CV. When I made a mistake on my application, at least my certificate wasn’t one.", name: "Aisha Ramdin", detail: "BSc (Hons) Computer Science, 2026", href: "/login", action: "Sign in to see your certificates" },
  { role: "The recruiter", quote: "Forty applicants, forty certificates, one paste. I keep the results in the hiring file.", name: "Kevin Lam", detail: "Talent lead, Island Software, Ebène", href: "/register/employer", action: "Register as an employer" },
];

const spec = [
  ["What is compared", "The certificate the university stored, and its fingerprint on a public ledger."],
  ["Public ledger", "Polygon Amoy (test network for this project)."],
  ["Who can change a record", "Nobody. A university can only withdraw a certificate, publicly, with a reason."],
  ["Cost to check", "Free."],
  ["Account needed", "No."],
  ["Bulk checks", "Up to 100 IDs per run, for registered employers."],
  ["Results", "Valid, revoked, tampered, not yet confirmed or not found. If a check cannot finish, we say so and never call it a result."],
];

const checkIt = <button className={clsx(buttonStyles({ size: "xl", variant: "onCharcoal" }), "rounded-none! max-md:px-4!")} type="submit">Check it<ArrowRight aria-hidden="true" className="size-[18px]" strokeWidth={2.5} /></button>;
const property = (name: "--wait" | "--from", value: string) => ({ [name]: value }) as CSSProperties;

/** A headline line that rises out of its mask as it scrolls into view. */
function Rising({ children }: { children: ReactNode }) {
  return <span className={motion.scrollLine}><span>{children}</span></span>;
}

export default function HomePage() {
  return (
    <div className={clsx(displayFonts, "flex min-h-dvh flex-col bg-paper")}>
      <PublicHeader />
      <main>
        <section aria-labelledby="hero-title" className="relative overflow-hidden bg-charcoal text-on-charcoal on-charcoal">
          <Guilloche className="absolute -bottom-[560px] -left-[420px] size-[1000px] max-w-none max-md:-bottom-[330px] max-md:-left-[260px] max-md:size-[640px]" opacity={0.2} />
          <div className="display-column relative grid items-center gap-10 pt-8 pb-12 md:pt-12 md:pb-[88px] lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
            <div className={clsx("flex min-w-0 flex-col gap-5 md:gap-[30px]", motion.leave)}>
              <p className={clsx(motion.label, motion.fade, "text-brass-light")}>[ 01 ] Verify a certificate</p>
              <h1 className={clsx(motion.heavy, "text-[clamp(56px,8.9vw,128px)]/[1]")} id="hero-title">
                <span className={motion.line}><span>Don’t take</span></span>{" "}
                <span className={motion.line}><span style={property("--wait", "0.1s")}>anyone’s <span className={clsx(motion.accent, "text-brass-light")}>word</span></span></span>{" "}
                <span className={motion.line}><span style={property("--wait", "0.2s")}>for it.</span></span>
              </h1>
              <p className={clsx("max-w-[560px] text-[17px]/[26px] text-on-charcoal-muted md:text-[21px]/[31px]", motion.fade)} style={property("--wait", "0.45s")}>Not ours, and not even the university’s. Testamur checks a certificate against a public record nobody can rewrite, and shows you the evidence. It takes a few seconds and costs nothing.</p>
              {/* Phones: the camera first, then /verify for typing. From 768 px: a field for the ID. */}
              <div className={clsx("flex flex-col gap-3.5 md:hidden", motion.fade)} style={property("--wait", "0.6s")}>
                <QrScanButton className={clsx(buttonStyles({ size: "xl", variant: "onCharcoal" }), "rounded-none!")}><ScanLine aria-hidden="true" className="size-5" />Scan the QR code</QrScanButton>
                <ButtonLink className="rounded-none!" href="/verify" size="xl" variant="onCharcoalOutline">Type the certificate ID</ButtonLink>
              </div>
              <div className={clsx("flex max-w-[640px] flex-col gap-3 max-md:hidden", motion.fade)} style={property("--wait", "0.6s")}>
                <p aria-hidden="true" className={clsx(motion.label, "text-brass-light")}>Certificate ID · printed next to the QR code</p>
                <HeroIdForm id="hero-certificate-uid" name="Verify a certificate">{checkIt}</HeroIdForm>
                <div className="flex flex-wrap items-center gap-x-[22px] gap-y-2 text-body">
                  <QrScanButton className={clsx("inline-flex items-center gap-2 rounded-sm", brassLink)}><ScanLine aria-hidden="true" className="size-[18px]" />Scan the QR code instead</QrScanButton>
                  <span className="text-on-charcoal-muted">No account. Nothing to install.</span>
                </div>
              </div>
            </div>
            <div className={clsx("max-lg:hidden", motion.drift)}><HeroCertificate className="pt-10 pb-12" /></div>
          </div>
        </section>

        {/* Each fact is said again further down. The strip moves with the page, never by itself. */}
        <div aria-hidden="true" className="overflow-hidden bg-brass py-[18px] text-charcoal" data-cut-on-purpose="">
          <div className={clsx(motion.label, motion.pass, "flex w-max text-[14px]/4!")}>
            {[...facts, ...facts].map((fact, index) => <span className="flex gap-[26px] px-[26px] whitespace-nowrap" key={index}>{fact}<span>✳</span></span>)}
          </div>
        </div>

        {/* Phones: the ways in come straight after the hero. */}
        <nav aria-label="Get started" className="display-column border-t-2 border-charcoal pt-7 pb-10 md:hidden">
          <p className={clsx(motion.label, "mb-3 text-brass-dark")}>Get started</p>
          <ul className="border-t-2 border-charcoal">
            {starts.map((start) => (
              <li className="border-b border-line" key={start.href}>
                <Link className="flex items-center gap-3 rounded-sm py-[18px]" href={start.href}>
                  <span className="flex-1"><span className={clsx(motion.heavy, "block text-[24px]/7")}>{start.title}</span><span className="text-[15px]/[22px] text-neutral-600">{start.text}</span></span>
                  <ArrowRight aria-hidden="true" className="size-5 shrink-0" />
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <section aria-labelledby="how-title" className="scroll-mt-4 border-t-2 border-charcoal" id="how-it-works">
          <div className={section}>
            <div className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-4 md:mb-6">
              <div>
                <p className={sectionLabel}>[ 02 ] How it works</p>
                <h2 className={clsx(heading, "mt-3")} id="how-title"><Rising>Three steps.</Rising> <Rising>One <span className={clsx(motion.accent, "text-brass-deep")}>honest</span> answer.</Rising></h2>
              </div>
              <p className={clsx(lead, "max-w-[380px]")}>No blockchain knowledge needed. You only ever see the last step.</p>
            </div>
            <ol className={motion.rail}>
              {steps.map((step, index) => (
                <li className={clsx("grid gap-x-8 gap-y-3 border-t border-line py-7 md:grid-cols-[110px_minmax(0,1fr)] lg:grid-cols-[140px_minmax(0,1fr)_260px] lg:items-baseline", motion.reveal)} key={step.title}>
                  <span aria-hidden="true" className={clsx(motion.heavy, motion.number, "text-[64px]/[0.8] lg:text-[88px]/[0.8]")}>0{index + 1}</span>
                  <div><h3 className={stepTitle}>{step.title}</h3><p className={clsx(lead, "mt-2.5 max-w-[620px]")}>{step.text}</p></div>
                  <p aria-hidden="true" className={clsx(motion.label, "text-right text-brass-dark max-lg:hidden")}>↳ {step.place}</p>
                </li>
              ))}
              <li className={clsx("grid gap-x-8 gap-y-3 border-t border-line pt-7 md:grid-cols-[110px_minmax(0,1fr)] lg:grid-cols-[140px_minmax(0,1fr)]", motion.reveal)}>
                <span aria-hidden="true" className={clsx(motion.heavy, motion.number, "text-[64px]/[0.8] text-brass-deep lg:text-[88px]/[0.8]")}>04</span>
                <div className="flex flex-col gap-4">
                  <h3 className={stepTitle}>You get one of five answers.</h3>
                  <p className={clsx(lead, "max-w-[680px]")}>Each says what it means and what to do next. If the check cannot finish, for example because of a network problem, we tell you that instead, and never call it a result.</p>
                  <ul className="mt-1.5 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-5">
                    {answers.map(({ name, text, Icon, card, title, body }, index) => (
                      <li className={clsx("flex flex-col gap-1.5 border px-[18px] py-4", card, motion.reveal)} key={name} style={property("--from", `${index * 12}%`)}>
                        <h4 className={clsx("flex items-center gap-2 text-[18px]/6 font-semibold", title)}><Icon aria-hidden="true" className="size-[18px] shrink-0" strokeWidth={2.4} />{name}</h4>
                        <p className={clsx("text-[15px]/[21px]", body)}>{text}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              </li>
            </ol>
          </div>
        </section>

        <section aria-labelledby="who-title" className="scroll-mt-4 border-t-2 border-charcoal bg-paper-2" id="who">
          <div className={section}>
            <p className={sectionLabel}>[ 03 ] Who it’s for</p>
            <h2 className={clsx(heading, "mt-3 mb-9 md:mb-10")} id="who-title"><Rising>Three people,</Rising> <Rising>one <span className={clsx(motion.accent, "text-brass-deep")}>certificate.</span></Rising></h2>
            <div className="grid border-y-[1.5px] border-charcoal lg:grid-cols-3">
              {people.map((person, index) => (
                <figure className={clsx("flex flex-col gap-[18px] border-charcoal py-7 max-lg:not-first:border-t lg:px-8 lg:pt-[30px] lg:pb-8 lg:not-first:border-l-[1.5px]", motion.reveal)} key={person.role} style={property("--from", `${index * 15}%`)}>
                  <p className={clsx(motion.label, "text-brass-dark")}>[ {"ABC"[index]} ] {person.role}</p>
                  <blockquote className={clsx(motion.accent, "text-[22px]/[30px] tracking-normal! md:text-[26px]/[35px]")}>“{person.quote}”</blockquote>
                  <figcaption className="text-[15px]/[22px] text-neutral-700"><strong className="block font-semibold text-neutral-900">{person.name}</strong>{person.detail}</figcaption>
                  <Link className={clsx("mt-auto w-fit rounded-sm text-body max-md:py-2", brassLink)} href={person.href}>{person.action} →</Link>
                </figure>
              ))}
            </div>
            <p className={clsx(motion.label, "mt-3.5 text-neutral-600")}>Illustrative people and quotes</p>
          </div>
        </section>

        <section aria-labelledby="spec-title" className="scroll-mt-4 border-t-2 border-charcoal" id="spec">
          <div className={clsx(section, "grid gap-x-14 gap-y-9 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)]")}>
            <div className="self-start lg:sticky lg:top-6">
              <p className={sectionLabel}>[ 04 ] Spec sheet</p>
              <h2 className={clsx(heading, "mt-3")} id="spec-title"><Rising>For the</Rising> <Rising><span className={clsx(motion.accent, "text-brass-deep")}>sceptics.</span></Rising></h2>
              <p className={clsx(lead, "mt-[18px] max-w-[400px]")}>Examiners, recruiters and anyone who likes to know exactly how a thing works.</p>
            </div>
            <dl>
              {spec.map(([term, text]) => (
                <div className={clsx("grid gap-x-8 gap-y-1.5 border-t border-line py-[18px] md:grid-cols-[220px_minmax(0,1fr)] xl:grid-cols-[300px_minmax(0,1fr)]", motion.rule)} key={term}>
                  <dt className={clsx(motion.label, "pt-1.5 text-brass-dark")}>{term}</dt>
                  <dd className="text-[18px]/[27px] md:text-[20px]/[29px]">{text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section aria-labelledby="try-title" className="relative overflow-hidden bg-charcoal text-on-charcoal on-charcoal">
          <div aria-hidden="true" className={clsx("absolute -top-[260px] -right-[300px] size-[900px] max-md:-top-[200px] max-md:-right-[320px] max-md:size-[600px]", motion.turn)}><Guilloche className="size-full" opacity={0.28} /></div>
          <div className="display-column relative flex flex-col gap-7 py-16 md:gap-8 md:py-24">
            <p className={clsx(motion.label, motion.typed, "text-brass-light")}>[ 05 ] Try it</p>
            <h2 className={clsx(motion.heavy, "text-[clamp(44px,8.3vw,120px)]/[1]")} id="try-title"><Rising>Got a certificate</Rising> <Rising>in front of <span className={clsx(motion.accent, "text-brass-light")}>you?</span></Rising></h2>
            <HeroIdForm className={clsx("max-w-[760px]", motion.settle)} id="try-certificate-uid" name="Try it">{checkIt}</HeroIdForm>
          </div>
        </section>
      </main>
      <PublicFooter className="mt-auto" />
    </div>
  );
}
