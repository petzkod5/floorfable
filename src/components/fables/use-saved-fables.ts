import { useState } from "react";

import { AppError } from "../app-error.ts";
import { SignedOutError } from "../signed-out-error.ts";
import { deleteFable } from "./fables-api.ts";
import { useFableList } from "./use-fable-list.ts";
import type { FableList } from "./use-fable-list.ts";

export type FableMessage = { about: "saving" | "deleting"; text: string; isProblem: boolean };
export type SavedFables = Pick<FableList, "status" | "fables"> & {
  message: FableMessage | null;
  isWorking: boolean;
  save: (asCopy: boolean) => void;
  discard: (id: string) => void;
};
type SavedFablesOptions = {
  ownerId: string;
  onSave: (asCopy: boolean) => Promise<void>;
  onDeleted: (id: string) => void;
  onSignedOut: () => void;
};

export function useSavedFables({ ownerId, onSave, onDeleted, onSignedOut }: SavedFablesOptions): SavedFables {
  const [message, setMessage] = useState<FableMessage | null>(null);
  const [isWorking, setIsWorking] = useState(false);
  const { status, fables, reload } = useFableList(ownerId, onSignedOut);

  async function attempt(about: FableMessage["about"], job: () => Promise<void>, done: string): Promise<void> {
    setIsWorking(true);
    setMessage(null);
    const problem = await problemOf(job, onSignedOut);
    setIsWorking(false);
    setMessage({ about, text: problem ?? done, isProblem: problem !== null });
    await reload();
  }

  async function discard(id: string): Promise<void> {
    await deleteFable({ id, ownerId });
    onDeleted(id);
  }

  return {
    status,
    fables,
    message,
    isWorking,
    save: (asCopy) => {
      void attempt("saving", async () => onSave(asCopy), "Saved.");
    },
    discard: (id) => {
      void attempt("deleting", async () => discard(id), "Deleted.");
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
