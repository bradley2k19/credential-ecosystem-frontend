"use client";

import { clsx } from "clsx";
import type { ComponentProps } from "react";
import { controlStyles } from "@/components/ui/Field";

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={clsx(controlStyles, "min-h-20 resize-y max-md:min-h-20", className)} {...props} />;
}
