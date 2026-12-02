"use client";

import dynamic from "next/dynamic";

// Loaded on its own, so nothing of the style guide is part of another page's bundle.
const Showcase = dynamic(() => import("@/components/design-system/Showcase").then((module) => module.Showcase), {
  ssr: false,
  loading: () => <p className="p-10 text-body-sm text-neutral-600" role="status">Loading the design system…</p>,
});

export function ShowcaseLoader() {
  return <Showcase />;
}
