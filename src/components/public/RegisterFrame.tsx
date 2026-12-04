import { clsx } from "clsx";
import Link from "next/link";
import type { ReactNode } from "react";
import { Guilloche } from "@/components/public/Guilloche";
import { publicSerif } from "@/components/public/publicFonts";
import { Logo } from "@/components/ui/Logo";
import { BRAND } from "@/lib/brand";

const numerals = ["I", "II", "III", "IV"];

/**
 * The split page around a registration form: what it is for and what happens next on charcoal, the form on white. On phones
 * the charcoal part is only the header. Once the form is done (it then contains `data-registered`), the white side turns to
 * parchment. Rendered on the server.
 */
export function RegisterFrame({ eyebrow, promise, steps, title, intro, other, children }: {
  eyebrow: string;
  promise: string;
  steps: { title: string; text: string }[];
  /** The heading of the form, and a sentence under it. */
  title: string;
  intro?: string;
  /** The other kind of registration. */
  other: { href: string; label: string };
  children: ReactNode;
}) {
  return (
    <div className={clsx(publicSerif.variable, "flex min-h-dvh flex-col bg-white lg:flex-row")}>
      <div className="relative shrink-0 overflow-hidden bg-charcoal px-4 text-white on-charcoal lg:w-[42%] lg:max-w-[600px] lg:px-14 lg:pt-10 lg:pb-16">
        <Guilloche className="absolute -bottom-[360px] -left-[330px] hidden size-[820px] max-w-none lg:block" opacity={0.32} />
        <div className="relative flex h-[60px] items-center lg:h-auto"><Link aria-label={`${BRAND.name} home`} className="rounded-sm" href="/"><Logo className="h-5 w-auto lg:h-6" decorative tone="reversed" /></Link></div>
        <div className="relative mt-14 hidden lg:block">
          <p className="eyebrow-public text-brass-light">{eyebrow}</p>
          <p className="mt-4 font-serif text-[clamp(36px,3.6vw,52px)]/[1.1] font-semibold">{promise}</p>
          <ol className="mt-10">
            {steps.map((step, index) => (
              <li className="grid grid-cols-[56px_minmax(0,1fr)] gap-4 border-t border-brass-light/30 py-4" key={step.title}>
                <span aria-hidden="true" className="font-serif text-[30px]/none font-semibold text-brass-light">{numerals[index]}</span>
                <span className="text-body text-brand-100"><span className="mb-1 block text-h3 text-white">{step.title}</span>{step.text}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <main className="group/main relative flex min-w-0 flex-1 flex-col gap-7 overflow-hidden px-4 pt-6 pb-12 has-data-registered:bg-parchment lg:px-14 lg:pt-10 lg:pb-[72px]">
        <Guilloche className="absolute -right-[280px] -bottom-[200px] hidden size-[560px] max-w-none group-has-data-registered/main:block" opacity={0.25} />
        <div className="relative flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[15px] text-neutral-600 group-has-data-registered/main:hidden">
          <Link className="text-link rounded-sm py-2 font-semibold" href={other.href}>{other.label}</Link>
          <span>Already registered? <Link className="text-link rounded-sm py-2 font-semibold" href="/login">Sign in</Link></span>
        </div>
        <div className="relative w-full max-w-[620px]">
          <div className="mb-6 group-has-data-registered/main:hidden lg:mt-4">
            <h1 className="font-serif text-[30px]/[38px] font-semibold lg:text-[34px]/[42px]">{title}</h1>
            {intro && <p className="mt-2 text-[17px]/[26px] text-neutral-700">{intro}</p>}
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}

/** The top of what replaces the form: the brass seal, and what happened. */
export function RegisteredMark({ children }: { children: ReactNode }) {
  return (
    <>
      <svg aria-hidden="true" fill="none" height="94" viewBox="0 0 94 94" width="94">
        <circle cx="47" cy="47" r="45" stroke="var(--brass)" strokeWidth="3" />
        <circle cx="47" cy="47" r="36" stroke="var(--brass)" />
        <path d="m30 50 11 10 22-29" stroke="var(--charcoal)" strokeLinecap="round" strokeLinejoin="round" strokeWidth="6" />
      </svg>
      <p className="eyebrow-public text-brass-dark">{children}</p>
    </>
  );
}
