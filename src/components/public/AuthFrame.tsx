import { clsx } from "clsx";
import { Check } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Guilloche } from "@/components/public/Guilloche";
import { publicSerif } from "@/components/public/publicFonts";
import { Logo } from "@/components/ui/Logo";
import { BRAND } from "@/lib/brand";

/**
 * The page around signing in, registering and changing a password: the logo, and the form in the middle. With `panel`,
 * a navy panel fills the other half from 1024 px. Use it from a server component, so the artwork is not shipped as
 * JavaScript.
 */
export function AuthFrame({ panel, children }: { panel?: ReactNode; children: ReactNode }) {
  return (
    <div className={clsx(publicSerif.variable, "flex min-h-dvh bg-background")}>
      <div className="flex min-w-0 flex-1 flex-col gap-8 p-4 md:p-8">
        <Link aria-label={`${BRAND.name} home`} className="w-fit rounded-sm p-1" href="/"><Logo className="h-6 w-auto" decorative /></Link>
        <main className="flex flex-1 items-center justify-center pb-8">
          <div className="w-full max-w-[400px]">{children}</div>
        </main>
      </div>
      {/* Not an <aside>: the pages here have no sidebar, and it only repeats what the home page says. */}
      {panel && <div className="relative hidden w-[47%] shrink-0 items-center justify-center overflow-hidden bg-navy px-12 py-14 text-white lg:flex">{panel}</div>}
    </div>
  );
}

const promises = [
  ["Genuine", "issued by a vetted institution."],
  ["Unaltered", "matched against a public record nobody can edit."],
  ["Still valid", "revocations show up straight away."],
];

/** The sign-in page's panel: what the product promises. */
export function SignInPanel() {
  return (
    <>
      <Guilloche className="absolute top-1/2 left-1/2 size-[900px] max-w-none -translate-x-1/2 -translate-y-1/2" />
      <div className="relative flex max-w-[460px] flex-col items-center gap-7 text-center">
        <div className="bg-navy px-8 py-6"><Logo className="w-[258px]" tone="white" variant="stacked" /></div>
        <h2 className="font-serif text-[32px]/[40px] font-semibold">A certificate you can check yourself, in seconds.</h2>
        <ul className="flex flex-col items-center gap-3.5 text-[17px]/[25px] text-brand-100">
          {promises.map(([name, text]) => (
            <li className="flex gap-2.5" key={name}>
              <Check aria-hidden="true" className="mt-1 size-[18px] shrink-0 text-brass-light" strokeWidth={2.5} />
              <span>{name}: {text}</span>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
