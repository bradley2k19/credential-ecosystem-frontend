import { clsx } from "clsx";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Guilloche } from "@/components/public/Guilloche";
import { publicSerif } from "@/components/public/publicFonts";
import { SignedInAs } from "@/components/public/SignedInAs";
import { Logo } from "@/components/ui/Logo";

export const metadata: Metadata = { title: "Choose your own password" };

/** No navigation here: until the password is changed, there is nowhere else this session can go. */
export default function ChangePasswordLayout({ children }: { children: ReactNode }) {
  return (
    <div className={clsx(publicSerif.variable, "relative flex min-h-dvh flex-col overflow-hidden bg-parchment")}>
      <Guilloche className="absolute -right-[300px] -bottom-[300px] size-[760px] max-w-none max-md:hidden" opacity={0.3} />
      <header className="relative bg-charcoal text-white on-charcoal">
        <div className="public-column flex h-16 items-center justify-between gap-4">
          <Logo className="h-5 w-auto shrink-0 md:h-[22px]" tone="reversed" />
          <SignedInAs />
        </div>
      </header>
      <main className="relative flex flex-1 justify-center px-4 py-9 md:px-6 md:py-[72px]">
        <div className="w-full max-w-[500px]">{children}</div>
      </main>
    </div>
  );
}
