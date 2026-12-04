import type { Metadata } from "next";
import { RegistrationForm } from "@/components/RegistrationForm";
import { RegisteredMark, RegisterFrame } from "@/components/public/RegisterFrame";
import { signInFields, type RegistrationFieldGroup } from "@/components/registrationFields";
import { ButtonLink } from "@/components/ui/ButtonLink";

export const metadata: Metadata = { title: "Register as an employer" };

const steps = [
  { title: "Paste or upload up to 100 IDs", text: "We check them in groups and show each result as it arrives." },
  { title: "Download the results", text: "A spreadsheet file for your hiring records, with every answer." },
  { title: "Keep a record", text: "Your history and reports stay in your account. Always free." },
];

const groups: RegistrationFieldGroup[] = [
  signInFields("Work email", "You will sign in with this."),
  {
    legend: "Your company",
    fields: [
      { name: "companyName", label: "Company name", hint: "Graduates see this name when you check their certificates.", missing: "Enter the company’s name.", autoComplete: "organization" },
      { name: "registrationNumber", label: "Registration number", hint: "Business registration number (BRN).", missing: "Enter the company’s registration number.", mono: true, half: true },
      { name: "industry", label: "Industry", missing: "Enter the industry.", half: true },
      { name: "contactEmail", label: "Contact email", missing: "Enter a contact email address.", type: "email", autoComplete: "email" },
    ],
  },
];

export default function RegisterEmployerPage() {
  return (
    <RegisterFrame
      eyebrow="For employers"
      intro="Your account is ready straight away. Anyone can check a single certificate without one."
      other={{ href: "/register/institution", label: "Register an institution instead" }}
      promise="Check graduates by the hundred."
      steps={steps}
      title="Register as an employer"
    >
      <RegistrationForm
        doneNext={(
          <>
            <p className="text-[17px]/[26px] text-neutral-700"><strong className="font-semibold text-neutral-900">Your account is ready.</strong> Sign in to check certificates one at a time, or up to 100 at once, and to keep a record of every check.</p>
            <ButtonLink className="max-sm:w-full" href="/login" size="lg" variant="primary">Sign in</ButtonLink>
          </>
        )}
        doneTop={<RegisteredMark>Account created</RegisteredMark>}
        groups={groups}
        submitLabel="Create account"
        type="employer"
      />
    </RegisterFrame>
  );
}
