import type { ReactNode } from "react";

import type { Question } from "../saving/use-saving.ts";
import { WaitingReminder } from "./WaitingReminder.tsx";

type LeaveNoteProps = { question: Question; reminders: number };

export function LeaveNote({ question, reminders }: LeaveNoteProps): ReactNode {
  const { title, answer } = question;
  return (
    <div className="note problem choices">
      <p role="alert">
        The last changes to {title} aren&apos;t saved yet.
        <small>If you leave now, they&apos;re lost.</small>
      </p>
      <WaitingReminder reminders={reminders} question={question} />
      <button type="button" onClick={() => answer("stay")}>
        Stay here
      </button>
      <button type="button" onClick={() => answer("left")}>
        Leave without saving
      </button>
    </div>
  );
}
