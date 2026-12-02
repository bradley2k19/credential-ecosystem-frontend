"use client";

import { useRef, useState, type FocusEvent, type ReactNode } from "react";

/**
 * Names an icon on hover and keyboard focus, to the right of it. Only for a control that already has an accessible name
 * (the tooltip is hidden from screen readers), never for explanations: those go in a popover. It is drawn at a fixed
 * position, so a scrolling sidebar cannot clip it. Escape hides it.
 */
export function Tooltip({ label, children }: { label: string; children: ReactNode }) {
  const wrapperRef = useRef<HTMLSpanElement>(null);
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);

  function show() {
    const rect = wrapperRef.current?.firstElementChild?.getBoundingClientRect();
    if (rect) setPosition({ top: rect.top + rect.height / 2, left: rect.right + 10 });
  }
  const hide = () => setPosition(null);

  return (
    <span
      className="contents"
      onBlur={hide}
      onClick={hide}
      // A mouse click also focuses; only keyboard focus shows the tooltip.
      onFocus={(event: FocusEvent<HTMLElement>) => { if (event.target.matches(":focus-visible")) show(); }}
      onKeyDown={(event) => { if (event.key === "Escape") hide(); }}
      onMouseEnter={show}
      onMouseLeave={hide}
      ref={wrapperRef}
    >
      {children}
      {position && (
        <span
          aria-hidden="true"
          className="pointer-events-none fixed z-(--z-tooltip) -translate-y-1/2 rounded-sm bg-neutral-900 px-2 py-1 text-caption whitespace-nowrap text-white"
          data-shell-tooltip=""
          style={position}
        >
          {label}
        </span>
      )}
    </span>
  );
}
