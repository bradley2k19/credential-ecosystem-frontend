"use client";

import { useState } from "react";
import { Specimen } from "@/components/design-system/Foundations";
import { Guilloche } from "@/components/public/Guilloche";
import { HeroCertificate } from "@/components/public/HeroCertificate";
import { WhereTheIdIs } from "@/components/public/SampleCertificate";
import { Button } from "@/components/ui/Button";
import { ErrorSummary } from "@/components/ui/ErrorSummary";
import { Field, Input } from "@/components/ui/Field";

/** What only the public marketing pages use: Home, Verify entry, registering, the first password, and the sign-in panel. */
export function PublicSpecimens() {
  const [attempt, setAttempt] = useState(0);
  return (
    <Specimen id="public" note="Charcoal, paper, brass and the guilloche sell; they never decide. Keep them out of the signed-in pages and of every verification result. Put “on-charcoal” on a charcoal container, and “[--focus:var(--brand-600)]” on a white box inside it. Brass text is brass-light on charcoal and brass-dark elsewhere." title="Public pages">
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="relative flex flex-col items-start gap-4 overflow-hidden rounded-lg bg-charcoal p-6 text-white on-charcoal">
          <Guilloche className="absolute -right-40 -bottom-40 size-[420px] max-w-none" />
          <p className="relative eyebrow-public text-brass-light">For institutions</p>
          <p className="relative font-serif text-h1">Issue certificates the world can check.</p>
          <div className="relative flex flex-wrap gap-3"><Button size="xl" variant="onCharcoal">Main action</Button><Button size="xl" variant="onCharcoalOutline">Second action</Button></div>
        </div>
        <div className="relative flex flex-col items-start gap-4 overflow-hidden rounded-lg bg-parchment p-6">
          <Guilloche className="absolute -right-40 -bottom-40 size-[420px] max-w-none" opacity={0.3} />
          <p className="relative eyebrow-public text-brass-dark">How it works</p>
          <p className="relative font-serif text-h1">A certificate in three acts.</p>
          <div className="relative flex flex-wrap gap-3"><Button size="xl" variant="primary">Main action</Button><Button loading loadingText="Saving…" size="xl" variant="primary">Save</Button><Button disabled size="xl" variant="primary">Disabled</Button></div>
        </div>
        <div className="rounded-lg bg-charcoal p-8"><HeroCertificate /></div>
        <div className="rounded-lg bg-parchment p-8"><WhereTheIdIs /></div>
      </div>
      <div className="mt-4 flex max-w-xl flex-col items-start gap-4 rounded-lg border border-neutral-100 bg-white p-5">
        <p className="text-body-sm text-neutral-700">ErrorSummary goes on top of a long form. It takes focus after each failed attempt, and each line leads to its field.</p>
        <Button onClick={() => setAttempt(attempt + 1)}>Try to register</Button>
        {attempt > 0 && <div className="w-full"><ErrorSummary attempt={attempt} problems={[{ fieldId: "specimen-number", message: "Enter the institution’s registration number." }]} subject="your registration" /></div>}
        <Field className="w-full" error={attempt > 0 && "Enter the institution’s registration number."} id="specimen-number" label="Registration number">{(control) => <Input {...control} mono />}</Field>
      </div>
    </Specimen>
  );
}
