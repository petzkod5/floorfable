import type { ReactNode } from "react";

import type { Question } from "../saving/use-saving.ts";

export function LeaveNote({ question: { title, answer } }: { question: Question }): ReactNode {
  return (
    <div className="note problem choices">
      <p role="alert">
        The last changes to {title} aren&apos;t saved yet.
        <small>If you leave now, they&apos;re lost.</small>
      </p>
      <button type="button" onClick={() => answer("stay")}>
        Stay here
      </button>
      <button type="button" onClick={() => answer("left")}>
        Leave without saving
      </button>
    </div>
  );
}
