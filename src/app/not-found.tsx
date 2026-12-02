import { PublicFrame } from "@/components/public/PublicFrame";
import { ButtonLink } from "@/components/ui/ButtonLink";

/** Any address that does not exist. It says nothing about certificates, so it cannot be read as a result. */
export default function NotFound() {
  return (
    <PublicFrame>
      <div className="mx-auto flex max-w-lg flex-col items-start gap-4 py-8 md:py-16">
        <h1 className="font-serif text-h1">There is no page at this address</h1>
        <p className="text-body text-neutral-700">The link may be mistyped or out of date. To check a certificate, enter its ID on the verification page.</p>
        <div className="flex flex-wrap gap-3"><ButtonLink href="/verify" size="lg" variant="primary">Verify a certificate</ButtonLink><ButtonLink href="/" size="lg">Go to the home page</ButtonLink></div>
      </div>
    </PublicFrame>
  );
}
