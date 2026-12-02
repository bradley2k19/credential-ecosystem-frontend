"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { CopyButton } from "@/components/ui/CopyButton";

/**
 * The sign-in slip: a temporary password that the server shows once. It stays on the page until "I have copied it" and
 * never goes into a toast, a URL or storage.
 *
 * The password is grouped in fours with spacing only. No spaces are added to the text, so selecting it by hand gives
 * the exact password, like the Copy button.
 */
export function SecretReveal({ title, email, password, onDismiss, testId }: {
  title: string;
  email?: string;
  password: string;
  onDismiss: () => void;
  testId?: string;
}) {
  const titleId = useId();
  const ref = useRef<HTMLElement>(null);

  // It appears after a form closes: bring the person (and their screen reader) to it.
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
    ref.current?.scrollIntoView({ block: "nearest" });
  }, []);

  return (
    <section aria-labelledby={titleId} className="overflow-hidden rounded-lg border border-neutral-200 bg-white" data-testid={testId} ref={ref} tabIndex={-1}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-neutral-100 px-5 py-3.5 max-md:px-4">
        <h2 className="min-w-0 text-body font-semibold wrap-anywhere" id={titleId}>{title}</h2>
        <span className="text-caption whitespace-nowrap text-neutral-600">Shown once</span>
      </div>
      <dl className="px-5 py-1 max-md:px-4">
        {email && <SlipRow label="Login email" value={email} what="login email"><span className="text-body-sm wrap-anywhere">{email}</span></SlipRow>}
        <SlipRow label="Temporary password" value={password} what="temporary password">
          <span className="font-mono text-[18px]/7 tracking-[0.06em]" data-secret="">
            {(password.match(/.{1,4}/g) ?? []).map((group, index) => <span className="mr-[0.6em] inline-block" key={index}>{group}</span>)}
          </span>
        </SlipRow>
      </dl>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-t border-neutral-100 bg-neutral-25 px-5 py-3 max-md:px-4">
        <p className="flex-1 basis-64 text-code text-neutral-700">Share this securely. They must change it when they first sign in. It will not be shown again.</p>
        <Button className="max-md:w-full" onClick={onDismiss}>I have copied it</Button>
      </div>
    </section>
  );
}

function SlipRow({ label, value, what, children }: { label: string; value: string; what: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 border-b border-dashed border-neutral-200 py-2.5 last:border-b-0 md:grid-cols-[9.5rem_minmax(0,1fr)_auto]">
      <dt className="text-code text-neutral-600 max-md:col-span-2">{label}</dt>
      <dd className="min-w-0">{children}</dd>
      <dd><CopyButton keepCopied value={value} what={what} /></dd>
    </div>
  );
}
