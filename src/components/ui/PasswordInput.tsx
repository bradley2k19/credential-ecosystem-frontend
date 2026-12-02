"use client";

import { clsx } from "clsx";
import { Eye, EyeOff } from "lucide-react";
import { useState, type ComponentProps } from "react";
import { Input } from "@/components/ui/Field";

/** A password input with a button that shows what was typed. */
export function PasswordInput({ className, ...props }: Omit<ComponentProps<"input">, "type">) {
  const [visible, setVisible] = useState(false);
  return (
    <span className="relative block">
      <Input className={clsx("pr-12", className)} {...props} type={visible ? "text" : "password"} />
      <button
        aria-label={visible ? "Hide password" : "Show password"}
        className="absolute inset-y-0.5 right-0.5 flex w-11 items-center justify-center rounded-md text-neutral-600 hover:text-neutral-900"
        onClick={() => setVisible(!visible)}
        type="button"
      >
        {visible ? <EyeOff aria-hidden="true" className="size-[18px]" /> : <Eye aria-hidden="true" className="size-[18px]" />}
      </button>
    </span>
  );
}
