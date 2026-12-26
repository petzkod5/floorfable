import { useEffect, useState } from "react";
import type { ReactNode } from "react";

import type { Progress } from "../use-latest-job.ts";
import { WaitingReminder } from "./WaitingReminder.tsx";

type ProgressNoteProps = { progress: Progress; reminders: number; onCancel: () => void };

export function ProgressNote({ progress, reminders, onCancel }: ProgressNoteProps): ReactNode {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setSeconds((passed) => passed + 1), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <div className="note">
      <p>
        {progress.task}
        <small>
          {seconds} s so far. {progress.news ?? (seconds < progress.patience.seconds && progress.patience.text)}
        </small>
        <WaitingReminder reminders={reminders} question={null} />
      </p>
      <button type="button" className="quiet" onClick={onCancel}>
        Cancel
      </button>
      <div className="tape" aria-hidden="true" />
    </div>
  );
}
