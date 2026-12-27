import { useEffect, useEffectEvent, useRef, useState } from "react";

import type { Fable, FableSummary } from "../../lib/fable.ts";
import { AppError } from "../app-error.ts";
import { requestFable } from "../fables/fables-api.ts";
import { lastUsedFirst } from "../fables/last-used.ts";
import { NoAnswerError } from "../no-answer-error.ts";
import { SignedOutError } from "../signed-out-error.ts";
import { loadOnceSaved } from "./load-once-saved.ts";
import { OPENING } from "./patience.ts";
import type { Saving } from "./saving/use-saving.ts";
import type { HomesControl } from "./use-homes.ts";
import { useLeaveHome } from "./use-leave-home.ts";

type ArrivalOptions = Pick<HomesControl, "job"> & {
  ownerId: string;
  saving: Saving;
  fables: FableSummary[];
  show: (fable: Fable) => void;
};

type Open = (fable: FableSummary) => Promise<void>;

const MOST_TRIED = 5;

export function useArrival({ ownerId, saving, fables, job, show }: ArrivalOptions): boolean {
  const leaveHome = useLeaveHome(saving, job);
  const [isArriving, setIsArriving] = useState(fables.length > 0);
  const hasStarted = useRef(false);

  const arrive = useEffectEvent(async (): Promise<void> => {
    await job.run(async (signal) => {
      const open = async ({ id }: FableSummary): Promise<void> => {
        const load = async (): Promise<Fable> => {
          job.report(OPENING);
          return requestFable({ id, ownerId }, signal);
        };
        const loaded = await loadOnceSaved({ leaveHome, load, autosave: saving.autosave }, signal);
        if (loaded) {
          show(loaded);
        }
      };
      await openFirst(lastUsedFirst(fables).slice(0, MOST_TRIED), open, signal);
    });
    setIsArriving(false);
  });

  useEffect(() => {
    if (!hasStarted.current) {
      hasStarted.current = true;
      void arrive();
    }
  }, []);

  return isArriving;
}

async function openFirst([fable, ...others]: FableSummary[], open: Open, signal: AbortSignal): Promise<void> {
  if (!fable) {
    return;
  }
  try {
    await open(fable);
  } catch (error) {
    if (signal.aborted || !isAboutTheFable(error)) {
      throw error;
    }
    await openFirst(others, open, signal);
  }
}

function isAboutTheFable(error: unknown): boolean {
  if (error instanceof SignedOutError || error instanceof NoAnswerError) {
    return false;
  }
  if (!(error instanceof AppError)) {
    console.error(error);
  }
  return true;
}
