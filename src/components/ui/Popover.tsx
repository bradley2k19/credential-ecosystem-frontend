"use client";

import * as RadixPopover from "@radix-ui/react-popover";
import type { ReactNode } from "react";

/**
 * A short explanation opened from a link-like button ("What is a wallet?"). It stays open until it is dismissed and can
 * be read by keyboard, unlike a tooltip. Tooltips only label icons.
 */
export function ExplainPopover({ trigger, title, children }: { trigger: string; title: string; children: ReactNode }) {
  return (
    <RadixPopover.Root>
      <RadixPopover.Trigger className="text-link rounded-sm font-semibold">{trigger}</RadixPopover.Trigger>
      <RadixPopover.Portal>
        <RadixPopover.Content
          align="start"
          aria-label={title}
          className="z-(--z-dropdown) w-72 max-w-[calc(100vw-2rem)] rounded-lg border border-neutral-100 bg-white p-3.5 text-body-sm text-neutral-700 shadow-md"
          collisionPadding={16}
          sideOffset={8}
        >
          <p className="font-semibold text-neutral-900">{title}</p>
          {children}
        </RadixPopover.Content>
      </RadixPopover.Portal>
    </RadixPopover.Root>
  );
}
