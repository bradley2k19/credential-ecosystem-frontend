import { clsx } from "clsx";
import { Menu } from "lucide-react";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Logo } from "@/components/ui/Logo";
import { BRAND } from "@/lib/brand";

const navigation = [["#how-it-works", "How it works"], ["/register/institution", "Universities"], ["/register/employer", "Employers"], ["#spec", "Spec sheet"]];
const phoneMenu = [["/verify", "Verify a certificate"], ["/register/institution", "Register an institution"], ["/register/employer", "Register as an employer"], ["/login", "Sign in"]];
const footerLinks = [["/verify", "Verify"], ["/login", "Sign in"], ["/register/institution", "Register an institution"], ["/register/employer", "Register as an employer"]];
const brassUnderline = "underline decoration-brass decoration-2 underline-offset-[5px]";

/**
 * The charcoal header of the public marketing pages (Home and the Verify entry). Rendered on the server, like everything in
 * this folder: the home page's phone menu is a plain <details>, so it needs no JavaScript. /verify keeps only what
 * somebody holding a certificate needs.
 */
export function PublicHeader({ current }: { current?: "verify" }) {
  return (
    <header className="relative z-(--z-sticky) border-b border-paper/15 bg-charcoal text-on-charcoal on-charcoal">
      {current !== "verify" && (
        <div className="display-column flex justify-between gap-6 pt-2.5 font-mono text-caption tracking-[0.12em] uppercase max-md:hidden">
          <span>Testamur · public record of academic certificates</span>
          <span className="max-lg:hidden">Port Louis · 20.16° S, 57.50° E</span>
          <span className="text-brass-light">Free to check</span>
        </div>
      )}
      <div className={clsx("flex h-[60px] items-center justify-between gap-4", current === "verify" ? "public-column md:h-[72px]" : "display-column md:h-[88px]")}>
        <Link aria-label={`${BRAND.name} home`} className="rounded-sm" href="/"><Logo className="h-5 w-auto md:h-6" decorative tone="reversed" /></Link>
        <nav aria-label="Main" className="hidden items-center gap-6 text-body font-semibold md:flex lg:gap-[34px]">
          {current === "verify"
            ? <Link aria-current="page" className="flex h-[72px] items-center border-b-2 border-brass" href="/verify">Verify a certificate</Link>
            : navigation.map(([href, label]) => <Link className="rounded-sm decoration-brass decoration-2 underline-offset-[5px] hover:underline" href={href} key={href}>{label}</Link>)}
          <ButtonLink className="rounded-none!" href="/login" variant="onCharcoal">Sign in</ButtonLink>
        </nav>
        {current === "verify" ? (
          <Link className={clsx("-mr-2 flex min-h-11 items-center rounded-sm px-2 text-[15px] font-semibold md:hidden", brassUnderline)} href="/login">Sign in</Link>
        ) : (
          <details className="md:hidden">
            <summary aria-label="Menu" className="-mr-2 flex size-11 list-none items-center justify-center rounded-md hover:bg-white/10 [&::-webkit-details-marker]:hidden"><Menu aria-hidden="true" className="size-[22px]" /></summary>
            <nav aria-label="Main" className="absolute inset-x-0 top-full flex flex-col border-b border-paper/15 bg-charcoal px-4 pt-1 pb-4 text-[17px] shadow-md">
              {phoneMenu.map(([href, label]) => <Link className="flex min-h-12 items-center rounded-sm border-b border-white/15 last:border-b-0" href={href} key={href}>{label}</Link>)}
            </nav>
          </details>
        )}
      </div>
    </header>
  );
}

export function PublicFooter({ className }: { className?: string }) {
  return (
    <footer className={clsx("bg-charcoal text-on-charcoal-muted on-charcoal", className)}>
      <div className="display-column">
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 border-t border-paper/25 py-6 text-body-sm">
          <Logo className="h-[22px] w-auto" decorative tone="reversed" />
          <nav aria-label="Footer" className="flex flex-wrap gap-x-[22px] gap-y-1 max-md:order-last max-md:gap-y-0">
            {footerLinks.map(([href, label]) => <Link className={clsx("flex items-center rounded-sm py-1 text-on-charcoal max-md:min-h-11", brassUnderline)} href={href} key={href}>{label}</Link>)}
          </nav>
          <p>A final year project · University of Technology, Mauritius</p>
        </div>
      </div>
    </footer>
  );
}
