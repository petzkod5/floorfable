import { useEffect, useState } from "react";
import type { ReactNode } from "react";

import type { Progress } from "../use-latest-job.ts";
import { WaitingReminder } from "./WaitingReminder.tsx";

type ProgressNoteProps = { progress: Progress; reminders: number; onCancel: () => void };
type Clock = { startedAt: number; now: number };

const A_SECOND = 1000;

export function ProgressNote({ progress, reminders, onCancel }: ProgressNoteProps): ReactNode {
  const [clock, setClock] = useState(() => readClock(progress.startedAt));
  const seconds = Math.floor((clock.now - clock.startedAt) / A_SECOND);
  useEffect(() => {
    const timer = setInterval(() => setClock(({ startedAt }) => readClock(startedAt)), A_SECOND);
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

function readClock(startedAt?: number): Clock {
  const now = Date.now();
  return { startedAt: startedAt ?? now, now };
}
