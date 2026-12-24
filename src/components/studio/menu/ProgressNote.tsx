import { useEffect, useState } from "react";
import type { ReactNode } from "react";

import type { Progress } from "../use-latest-job.ts";

type ProgressNoteProps = { progress: Progress; onCancel: () => void };

export function ProgressNote({ progress, onCancel }: ProgressNoteProps): ReactNode {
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
          {seconds} s so far. {progress.patience}
        </small>
      </p>
      <button type="button" onClick={onCancel}>
        Cancel
      </button>
      <div className="tape" aria-hidden="true" />
    </div>
  );
}
