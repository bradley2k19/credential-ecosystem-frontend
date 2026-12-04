"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";

interface ErrorBoundaryProps {
  /** A short name for the log, e.g. "certificate preview". */
  name: string;
  /** When any of these change after a failure, the boundary tries to draw its children again. */
  resetKeys?: unknown[];
  fallback: (failure: { error: Error; reset: () => void }) => ReactNode;
  children: ReactNode;
}

interface ErrorBoundaryState {
  error: Error | null;
}

function sameKeys(a: unknown[] = [], b: unknown[] = []) {
  return a.length === b.length && a.every((value, index) => Object.is(value, b[index]));
}

/**
 * Catches errors thrown while drawing its children and shows a fallback instead of an empty page. Everything
 * outside the boundary keeps working.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return { error: error instanceof Error ? error : new Error(String(error)) };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(`The ${this.props.name} could not be drawn:`, error, info.componentStack);
  }

  componentDidUpdate(previous: ErrorBoundaryProps) {
    if (this.state.error && !sameKeys(previous.resetKeys, this.props.resetKeys)) this.reset();
  }

  reset = () => {
    this.setState({ error: null });
  };

  render() {
    return this.state.error ? this.props.fallback({ error: this.state.error, reset: this.reset }) : this.props.children;
  }
}

/** The message shown when drawing fails: what happened, the technical details collapsed, and ways forward. */
export function DrawingFailure({ title, error, children }: { title: string; error: Error; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-xl rounded-lg border-2 border-dashed border-neutral-300 bg-white p-6 text-[15px]/[23px]" role="alert">
      <p className="text-h3">{title}</p>
      <p className="mt-1 text-neutral-700">Your settings are kept. Try again, or go back to the last saved version.</p>
      <details className="mt-3 text-code text-neutral-700">
        <summary className="w-fit cursor-pointer rounded-sm font-semibold">Technical details</summary>
        <p className="mt-1 font-mono wrap-anywhere">{error.name}: {error.message}</p>
      </details>
      <div className="mt-5 flex flex-wrap gap-2.5">{children}</div>
    </div>
  );
}
