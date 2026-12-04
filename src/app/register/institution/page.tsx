import type { Metadata } from "next";
import { RegistrationForm } from "@/components/RegistrationForm";
import { RegisteredMark, RegisterFrame } from "@/components/public/RegisterFrame";
import { signInFields, type RegistrationFieldGroup } from "@/components/registrationFields";
import { ButtonLink } from "@/components/ui/ButtonLink";

export const metadata: Metadata = { title: "Register an institution" };

const steps = [
  { title: "You register", text: "About two minutes, right here." },
  { title: "We check who you are", text: "The platform administrator verifies your institution. You can sign in and set up meanwhile." },
  { title: "You set up", text: "Logo, seal, signatories and your own certificate design." },
  { title: "You are approved to issue", text: "Connect your institution’s wallet, a browser extension that holds your signing key, and we approve it." },
];

const groups: RegistrationFieldGroup[] = [
  signInFields("Email", "You will sign in with this. A shared registry address works well."),
  {
    legend: "Your institution",
    fields: [
      { name: "name", label: "Institution name", hint: "Exactly as it should appear on certificates. Only the platform administrator can change it later.", missing: "Enter the institution’s name.", autoComplete: "organization" },
      { name: "registrationNumber", label: "Registration number", missing: "Enter the institution’s registration number.", mono: true },
      { name: "address", label: "Address", missing: "Enter the institution’s address.", type: "address", autoComplete: "street-address" },
      { name: "contactEmail", label: "Contact email", hint: "Where the platform administrator can reach you.", missing: "Enter a contact email address.", type: "email", autoComplete: "email" },
    ],
  },
];

export default function RegisterInstitutionPage() {
  return (
    <RegisterFrame eyebrow="For institutions" other={{ href: "/register/employer", label: "Register as an employer instead" }} promise="Put your certificates on the public record." steps={steps} title="Register your institution">
      <RegistrationForm
        declaration="By registering you confirm you are authorised to act for this institution."
        doneNext={(
          <>
            <p className="text-[17px]/[26px] text-neutral-700">You are <strong className="font-semibold text-neutral-900">awaiting verification</strong> by the platform administrator. We do not send emails: once it is done, your institution is marked as verified when you sign in.</p>
            <div className="w-full border-t-2 border-neutral-900 pt-4 text-body text-neutral-700">
              <p className="font-semibold text-neutral-900">While you wait, you can</p>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                <li>add your logo, seal and signatories;</li>
                <li>design your certificate;</li>
                <li>install MetaMask, which you need to issue.</li>
              </ul>
            </div>
            <ButtonLink className="max-sm:w-full" href="/login" size="lg" variant="primary">Sign in and set up</ButtonLink>
          </>
        )}
        doneTop={<RegisteredMark>Registration received</RegisteredMark>}
        groups={groups}
        submitLabel="Register institution"
        type="institution"
      />
    </RegisterFrame>
  );
}
