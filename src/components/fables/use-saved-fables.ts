import { useState } from "react";

import { AppError } from "../app-error.ts";
import { SignedOutError } from "../signed-out-error.ts";
import { useFableList } from "./use-fable-list.ts";
import type { FableList, FableListOptions } from "./use-fable-list.ts";

type FableMessage = { text: string; isProblem: boolean };
export type SavedFables = FableList & {
  message: FableMessage | null;
  isWorking: boolean;
  discard: (id: string) => void;
};
type SavedFablesOptions = FableListOptions & { onDelete: (id: string) => Promise<void> };

export function useSavedFables({ onDelete, reloadKey, ...options }: SavedFablesOptions): SavedFables {
  const [message, setMessage] = useState<FableMessage | null>(null);
  const [timesWorked, setTimesWorked] = useState(0);
  const [isWorking, setIsWorking] = useState(false);
  const list = useFableList({ ...options, reloadKey: `${reloadKey} ${timesWorked}` });

  async function discard(id: string): Promise<void> {
    setIsWorking(true);
    setMessage(null);
    const problem = await problemOf(async () => onDelete(id), options.onSignedOut);
    setIsWorking(false);
    setMessage({ text: problem ?? "Deleted.", isProblem: problem !== null });
    setTimesWorked((times) => times + 1);
  }

  return {
    ...list,
    message,
    isWorking,
    discard: (id) => {
      void discard(id);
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
