import { useRef, useState } from "react";

import { SignedOutError } from "../signed-out-error.ts";
import { explainToUser } from "./explain-to-user.ts";
import type { Patience } from "./patience.ts";
import type { Reader } from "./readings/follow-reading.ts";

export type Progress = {
  task: string;
  patience: Patience;
  pictures: Blob[];
  reading?: string;
  news?: string | null;
  startedAt?: number;
};
type Job = (signal: AbortSignal) => Promise<void>;
export type LatestJob = {
  progress: Progress | null;
  problem: string | null;
  reminders: number;
  report: (progress: Progress) => void;
  watchFor: (signal: AbortSignal) => Pick<Reader, "signal" | "tell" | "onSignedOut">;
  clearProblem: () => void;
  run: (job: Job) => Promise<void>;
  cancel: () => void;
};

export function useLatestJob(onSignedOut: () => void): LatestJob {
  const [progress, setProgress] = useState<Progress | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [reminders, setReminders] = useState(0);
  const latest = useRef<AbortController | null>(null);

  async function run(job: Job): Promise<void> {
    if (latest.current) {
      setReminders((count) => count + 1);
      return;
    }
    const controller = new AbortController();
    latest.current = controller;
    setProblem(null);
    const error = await errorOf(job, controller.signal);
    if (latest.current === controller) {
      finish();
      setProblem(error === null ? null : explainToUser(error));
      if (error instanceof SignedOutError) {
        onSignedOut();
      }
    }
  }

  function cancel(): void {
    latest.current?.abort();
    finish();
  }

  function finish(): void {
    latest.current = null;
    setProgress(null);
    setReminders(0);
  }

  function watchFor(signal: AbortSignal): ReturnType<LatestJob["watchFor"]> {
    const tell = (news: string | null): void => {
      if (!signal.aborted) {
        setProgress((now) => now && { ...now, news });
      }
    };
    return { signal, tell, onSignedOut };
  }

  return {
    progress,
    problem,
    reminders,
    report: setProgress,
    watchFor,
    clearProblem: () => setProblem(null),
    run,
    cancel,
  };
}

async function errorOf(job: Job, signal: AbortSignal): Promise<unknown> {
  try {
    await job(signal);
    return null;
  } catch (error) {
    return signal.aborted ? null : error;
  }
}
