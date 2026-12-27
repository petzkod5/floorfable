import { useEffect, useState } from "react";
import type { ReactNode } from "react";

import type { Progress } from "../use-latest-job.ts";
import { WaitingReminder } from "./WaitingReminder.tsx";

type ProgressNoteProps = { progress: Progress; reminders: number; onCancel: () => void };

const A_SECOND = 1000;

export function ProgressNote({ progress, reminders, onCancel }: ProgressNoteProps): ReactNode {
  const [seconds, setSeconds] = useState(() => secondsSince(progress.startedAt));
  useEffect(() => {
    const timer = setInterval(() => setSeconds((passed) => passed + 1), A_SECOND);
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

function secondsSince(startedAt: number | undefined): number {
  return startedAt === undefined ? 0 : Math.floor((performance.now() - startedAt) / A_SECOND);
}
