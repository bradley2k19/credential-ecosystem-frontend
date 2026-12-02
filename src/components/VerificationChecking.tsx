import { LoaderCircle } from "lucide-react";

/** While the answer is not known: neutral colours only, never a verdict's. */
export function VerificationChecking({ heading: Heading = "h2" }: { heading?: "h1" | "h2" }) {
  return (
    <div className="mx-auto flex min-h-72 w-full max-w-lg flex-col items-center justify-center gap-3 rounded-xl border border-neutral-100 bg-white p-6 text-center" role="status">
      <LoaderCircle aria-hidden="true" className="size-9 animate-spin text-brand-700" />
      <Heading className="text-h3">Checking the certificate…</Heading>
      <p className="max-w-72 text-body-sm text-neutral-700">Comparing it with its public record. This usually takes a second or two.</p>
    </div>
  );
}
