/** One field of a registration form. The pages describe them on the server, so their text is not shipped as JavaScript. */
export interface RegistrationField {
  /** Its name in the API. */
  name: string;
  label: string;
  hint?: string;
  /** What to do when it is empty. */
  missing: string;
  type?: "email" | "password" | "address";
  mono?: boolean;
  /** Beside its neighbour from 640 px. */
  half?: boolean;
  autoComplete?: string;
}

export interface RegistrationFieldGroup {
  legend: string;
  fields: RegistrationField[];
}

export function signInFields(emailLabel: string, emailHint: string): RegistrationFieldGroup {
  return {
    legend: "Your sign-in",
    fields: [
      { name: "email", label: emailLabel, hint: emailHint, missing: "Enter the email address you will sign in with.", type: "email", autoComplete: "username" },
      { name: "password", label: "Password", hint: "Use a long one that you do not use anywhere else.", missing: "Enter a password.", type: "password", autoComplete: "new-password" },
    ],
  };
}
