import { useRouter } from "next/navigation";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { normaliseCertificateUid, resultPath, validateCertificateUid } from "@/lib/verification";

/**
 * A public form with one certificate ID, which opens that ID's result page: what was typed, what is wrong with it, and
 * the handlers. `onSameUid` is called instead when the ID already on the page (`initialUid`) is entered again.
 */
export function useCertificateIdForm({ initialUid = "", onSameUid }: { initialUid?: string; onSameUid?: () => void } = {}) {
  const router = useRouter();
  const [value, setValue] = useState(initialUid);
  const [error, setError] = useState("");

  return {
    value,
    error,
    onChange(event: ChangeEvent<HTMLInputElement>) {
      setValue(event.target.value);
      setError("");
    },
    onSubmit(event: FormEvent<HTMLFormElement>) {
      event.preventDefault();
      const uid = normaliseCertificateUid(value);
      const problem = validateCertificateUid(uid);
      if (problem) {
        setError(problem);
        event.currentTarget.querySelector("input")?.focus();
      } else if (onSameUid && uid === normaliseCertificateUid(initialUid)) onSameUid();
      else router.push(resultPath(uid));
    },
  };
}

/** Attributes of every certificate ID input: an ID is not a word, so phones must not correct or capitalise it. */
export const certificateIdInput = { autoCapitalize: "none", autoComplete: "off", autoCorrect: "off", name: "certificateUid", spellCheck: false } as const;
