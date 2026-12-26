import type { ReactNode } from "react";

import { describeWaiting } from "../describe-waiting.ts";
import type { Question } from "../saving/use-saving.ts";

type WaitingReminderProps = { reminders: number; question: Question | null };

export function WaitingReminder({ reminders, question }: WaitingReminderProps): ReactNode {
  return (
    reminders > 0 && (
      <strong key={reminders} className="reminder" role="alert">
        {describeWaiting(question)}
      </strong>
    )
  );
}
