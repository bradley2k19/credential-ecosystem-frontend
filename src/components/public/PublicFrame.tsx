import { clsx } from "clsx";
import Link from "next/link";
import type { ReactNode } from "react";
import { publicSerif } from "@/components/public/publicFonts";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Logo } from "@/components/ui/Logo";
import { BRAND } from "@/lib/brand";

/**
 * The quiet frame of the public verification pages: no sidebar, no session needed, so anyone who scans a QR code can use
 * them. No charcoal, brass or guilloche here, so nothing competes with a verdict. Rendered on the server.
 */
export function PublicFrame({ children }: { children: ReactNode }) {
  return (
    <div className={clsx(publicSerif.variable, "flex min-h-dvh flex-col bg-background")}>
      <header className="border-b border-neutral-100 bg-white">
        <div className="mx-auto flex h-14 max-w-[1200px] items-center justify-between gap-4 px-4 md:h-16 md:px-8">
          <Link aria-label={`${BRAND.name} home`} className="rounded-sm" href="/"><Logo className="h-5 w-auto md:h-6" decorative /></Link>
          <nav aria-label="Main" className="flex items-center gap-6 text-body-sm">
            <Link className="rounded-sm font-semibold hover:text-brand-800 max-md:hidden" href="/verify">Verify a certificate</Link>
            <Link className="rounded-sm text-neutral-700 hover:text-brand-800 max-md:hidden" href="/register/institution">For institutions</Link>
            <ButtonLink className="max-md:hidden" href="/login" variant="primary">Sign in</ButtonLink>
            <Link className="-mr-2 flex min-h-11 items-center rounded-sm px-2 font-semibold text-brand-700 underline underline-offset-3 md:hidden" href="/login">Sign in</Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 pt-5 pb-10 md:px-8 md:pt-10 md:pb-16">{children}</main>
      <footer className="border-t border-neutral-100 bg-white">
        <div className="mx-auto flex max-w-[1200px] flex-wrap justify-between gap-x-4 gap-y-1 px-4 py-5 text-code text-neutral-600 md:px-8">
          <span>Free to check. No account needed.</span>
          <span>A final year project, University of Technology, Mauritius</span>
        </div>
      </footer>
    </div>
  );
}
