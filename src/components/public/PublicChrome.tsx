import { clsx } from "clsx";
import { Menu } from "lucide-react";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Logo } from "@/components/ui/Logo";
import { BRAND } from "@/lib/brand";

const headerLink = "rounded-sm text-brand-100 hover:text-white";

/**
 * The navy header of the public marketing pages (Home and the Verify entry). Rendered on the server, like everything in
 * this folder: the home page's phone menu is a plain <details>, so it needs no JavaScript. /verify keeps only what
 * somebody holding a certificate needs.
 */
export function PublicHeader({ current }: { current?: "verify" }) {
  return (
    <header className="relative z-(--z-sticky) border-b border-brass-light/25 bg-navy text-white on-navy">
      <div className="public-column flex h-[60px] items-center justify-between gap-4 md:h-[72px]">
        <Link aria-label={`${BRAND.name} home`} className="rounded-sm" href="/"><Logo className="h-5 w-auto md:h-6" decorative tone="white" /></Link>
        <nav aria-label="Main" className="hidden items-center gap-7 text-[15px] md:flex">
          {current === "verify" ? (
            <Link aria-current="page" className="flex h-[72px] items-center border-b-2 border-brass font-semibold" href="/verify">Verify a certificate</Link>
          ) : (
            <>
              <Link className={headerLink} href="/verify">Verify a certificate</Link>
              <Link className={headerLink} href="#how-it-works">How it works</Link>
              <Link className={headerLink} href="#register">Register</Link>
            </>
          )}
          <ButtonLink href="/login" variant="onNavy">Sign in</ButtonLink>
        </nav>
        {current === "verify" ? (
          <Link className="-mr-2 flex min-h-11 items-center rounded-sm px-2 text-[15px] font-semibold underline underline-offset-3 md:hidden" href="/login">Sign in</Link>
        ) : (
          <details className="md:hidden">
            <summary aria-label="Menu" className="-mr-2 flex size-11 list-none items-center justify-center rounded-md hover:bg-white/10 [&::-webkit-details-marker]:hidden"><Menu aria-hidden="true" className="size-[22px]" /></summary>
            <nav aria-label="Main" className="absolute inset-x-0 top-full flex flex-col border-b border-brass-light/25 bg-navy px-4 pt-1 pb-4 text-[17px] shadow-md">
              {[["/verify", "Verify a certificate"], ["/register/institution", "Register an institution"], ["/register/employer", "Register as an employer"], ["/login", "Sign in"]].map(([href, label]) => (
                <Link className="flex min-h-12 items-center rounded-sm border-b border-white/15 last:border-b-0" href={href} key={href}>{label}</Link>
              ))}
            </nav>
          </details>
        )}
      </div>
    </header>
  );
}

const footerLinks = [["/verify", "Verify"], ["/login", "Sign in"], ["/register/institution", "Register an institution"], ["/register/employer", "Register as an employer"]];

export function PublicFooter({ className }: { className?: string }) {
  return (
    <footer className={clsx("bg-navy text-brand-100 on-navy", className)}>
      <div className="public-column flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-6 text-body-sm">
        <p>A final year project, University of Technology, Mauritius</p>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-[22px] gap-y-1 max-md:gap-y-0">
          {footerLinks.map(([href, label]) => <Link className="flex items-center rounded-sm py-1 text-white max-md:min-h-11 underline underline-offset-3 hover:no-underline" href={href} key={href}>{label}</Link>)}
        </nav>
      </div>
    </footer>
  );
}
