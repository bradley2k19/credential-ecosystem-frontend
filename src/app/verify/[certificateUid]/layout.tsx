import { clsx } from "clsx";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { displayFonts } from "@/components/public/displayFonts";
import motion from "@/components/public/display.module.css";
import { HeroIdForm } from "@/components/public/HeroIdForm";
import { PublicFooter } from "@/components/public/PublicChrome";
import { buttonStyles } from "@/components/ui/Button";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Logo } from "@/components/ui/Logo";
import { BRAND } from "@/lib/brand";

/** Charcoal frames a result (the header and "Another one?"); the verdict itself is always on paper. Rendered on the server. */
export default function VerificationResultLayout({ children }: { children: ReactNode }) {
  return (
    <div className={clsx(displayFonts, "flex min-h-dvh flex-col bg-paper")}>
      <header className="border-b border-paper/15 bg-charcoal text-on-charcoal on-charcoal">
        <div className="display-column flex h-[60px] items-center justify-between gap-4 md:h-20">
          <Link aria-label={`${BRAND.name} home`} className="rounded-sm" href="/"><Logo className="h-5 w-auto md:h-[22px]" decorative tone="reversed" /></Link>
          <nav aria-label="Main" className="flex items-center gap-7 text-[15px] font-semibold">
            <Link className="rounded-sm underline decoration-brass decoration-2 underline-offset-[5px] max-md:hidden" href="/#how-it-works">How checking works</Link>
            <ButtonLink className="rounded-none! max-md:min-h-11!" href="/verify" variant="onCharcoal">Check another</ButtonLink>
          </nav>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <section aria-labelledby="another-title" className="bg-charcoal text-on-charcoal on-charcoal">
        <div className="display-column flex flex-wrap items-center justify-between gap-x-10 gap-y-5 py-8 md:py-10">
          <h2 className={clsx(motion.heavy, "text-[36px]/none md:text-[48px]/none")} id="another-title">Another one<span className={clsx(motion.accent, "text-brass-light")}>?</span></h2>
          <HeroIdForm className="w-full max-w-[680px] lg:flex-1" id="another-certificate-uid" label="Another ID" name="Check another certificate">
            <button className={clsx(buttonStyles({ size: "xl", variant: "onCharcoal" }), "rounded-none! max-md:px-4!")} type="submit">Check it<ArrowRight aria-hidden="true" className="size-[18px]" strokeWidth={2.5} /></button>
          </HeroIdForm>
        </div>
      </section>
      <PublicFooter />
    </div>
  );
}
