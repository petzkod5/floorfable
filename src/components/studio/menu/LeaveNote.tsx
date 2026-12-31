import { useEffect, useRef } from "react";
import type { ReactNode, RefObject } from "react";

import { stayOnEscape } from "../../stay-on-escape.ts";
import { useBorrowedFocus } from "../../use-borrowed-focus.ts";
import type { Question } from "../saving/use-saving.ts";
import { WaitingReminder } from "./WaitingReminder.tsx";

type LeaveNoteProps = { question: Question; reminders: number; returnFocusTo: RefObject<HTMLElement | null> };

export function LeaveNote({ question, reminders, returnFocusTo }: LeaveNoteProps): ReactNode {
  const { title, answer } = question;
  const stay = useRef<HTMLButtonElement>(null);
  useBorrowedFocus(stay, true, returnFocusTo);
  useEffect(() => {
    stay.current?.closest(".note")?.scrollIntoView({ block: "nearest" });
  }, []);
  return (
    <div
      ref={stayOnEscape(() => answer("stay"))}
      className="note problem choices"
      role="group"
      aria-label={`Leave ${title} without saving?`}
    >
      <p role="alert">
        The last changes to {title} aren&apos;t saved yet.
        <small>If you leave now, they&apos;re lost.</small>
      </p>
      <WaitingReminder reminders={reminders} question={question} />
      <button ref={stay} type="button" className="quiet" onClick={() => answer("stay")}>
        Stay here
      </button>
      <button type="button" className="quiet" onClick={() => answer("left")}>
        Leave without saving
      </button>
    </div>
  );
}
