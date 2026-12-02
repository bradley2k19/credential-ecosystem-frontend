"use client";

import { useEffect, useId, useRef } from "react";

/**
 * On top of a long form: how many problems there are, each linking to its field. It takes focus when it appears and
 * again after every failed attempt (`attempt` changes), so it is read out and the links are the next thing to reach.
 */
export function ErrorSummary({ problems, attempt, subject }: {
  problems: { fieldId: string; message: string }[];
  attempt: number;
  /** "your registration" */
  subject: string;
}) {
  const titleId = useId();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    ref.current?.focus();
  }, [attempt]);

  return (
    <div aria-labelledby={titleId} className="flex flex-col gap-1.5 rounded-lg border-2 border-danger-700 bg-white px-4 py-3.5 text-[15px]/[22px]" ref={ref} role="alert" tabIndex={-1}>
      <p className="font-semibold text-danger-900" id={titleId}>There {problems.length === 1 ? "is 1 problem" : `are ${problems.length} problems`} with {subject}</p>
      <ul className="flex flex-col gap-1">
        {problems.map((problem) => (
          <li key={problem.fieldId}>
            <a
              className="rounded-sm text-danger-700 underline underline-offset-3 hover:text-danger-900"
              href={`#${problem.fieldId}`}
              onClick={(event) => { event.preventDefault(); document.getElementById(problem.fieldId)?.focus(); }}
            >
              {problem.message}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
