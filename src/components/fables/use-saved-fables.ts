import { useState } from "react";

import type { FableSummary } from "../../lib/fable.ts";
import { AppError } from "../app-error.ts";
import { SignedOutError } from "../signed-out-error.ts";
import { useFableList } from "./use-fable-list.ts";
import type { FableList, FableListOptions } from "./use-fable-list.ts";

type FableMessage = { text: string; isProblem: boolean };
export type SavedFables = Omit<FableList, "drop"> & {
  message: FableMessage | null;
  isWorking: boolean;
  discard: (fable: FableSummary) => void;
};
type SavedFablesOptions = FableListOptions & { isListOpen: boolean; onDelete: (id: string) => Promise<void> };

export function useSavedFables({ onDelete, reloadKey, isListOpen, ...options }: SavedFablesOptions): SavedFables {
  const [message, setMessage] = useState<FableMessage | null>(null);
  const [timesWorked, setTimesWorked] = useState(0);
  const [isWorking, setIsWorking] = useState(false);
  const { drop, ...list } = useFableList({ ...options, reloadKey: `${reloadKey} ${timesWorked}` });

  const [wasListOpen, setWasListOpen] = useState(isListOpen);
  if (wasListOpen !== isListOpen) {
    setWasListOpen(isListOpen);
    setMessage(isListOpen && message?.isProblem === true ? message : null);
  }

  async function discard({ id, title }: FableSummary): Promise<void> {
    setIsWorking(true);
    setMessage(null);
    const problem = await problemOf(async () => onDelete(id), options.onSignedOut);
    setIsWorking(false);
    if (problem === null) {
      drop(id);
    }
    setMessage({ text: problem ?? `Deleted ${title}.`, isProblem: problem !== null });
    setTimesWorked((times) => times + 1);
  }

  return {
    ...list,
    message,
    isWorking,
    discard: (fable) => {
      void discard(fable);
    },
  };
}

async function problemOf(job: () => Promise<void>, onSignedOut: () => void): Promise<string | null> {
  try {
    await job();
    return null;
  } catch (error) {
    if (error instanceof SignedOutError) {
      onSignedOut();
    }
    if (error instanceof AppError) {
      return error.message;
    }
    console.error(error);
    return "Something went wrong. Try again.";
  }
}
