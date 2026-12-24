import { useEffect, useState } from "react";

import { createSampleHome } from "../home.ts";
import { Autosave } from "./autosave.ts";
import { sendSave } from "./send-save.ts";
import { differs, titleOf } from "./work.ts";
import type { Work } from "./work.ts";

export type Leaving = "saved" | "left" | "stay";
export type Question = { title: string; answer: (leaving: Leaving) => void };
export type Saving = {
  autosave: Autosave<Work>;
  question: Question | null;
  leave: (signal?: AbortSignal) => Promise<Leaving>;
};

const FIRST_VIEW: Work["view"] = { units: "ft", sun: { on: false, settings: null } };

export function useSaving(ownerId: string): Saving {
  const [saving, setSaving] = useState(() => startSaving(ownerId));
  const { autosave } = saving;

  useEffect(() => saveWhenItMatters(autosave), [autosave]);

  async function ask(signal?: AbortSignal): Promise<Leaving> {
    const { promise, resolve: answer } = Promise.withResolvers<Leaving>();
    const stopWatching = autosave.subscribe(() => {
      if (autosave.isSettled) {
        answer("saved");
      }
    });
    signal?.addEventListener("abort", () => answer("stay"), { once: true });
    setSaving({ autosave, question: { title: titleOf(autosave.work.home), answer } });
    const leaving = await promise;
    stopWatching();
    setSaving({ autosave, question: null });
    return leaving;
  }

  async function leave(signal?: AbortSignal): Promise<Leaving> {
    const isSaved = await autosave.finish();
    signal?.throwIfAborted();
    return isSaved ? "saved" : ask(signal);
  }

  return { ...saving, leave };
}

function startSaving(ownerId: string): Pick<Saving, "autosave" | "question"> {
  const sample = { home: createSampleHome(), view: FIRST_VIEW };
  const autosave = new Autosave<Work>(sample, { send: async (save) => sendSave(ownerId, save), differs });
  return { autosave, question: null };
}

function saveWhenItMatters(autosave: Autosave<Work>): () => void {
  const listeners = new AbortController();
  const { signal } = listeners;
  const hurry = (): void => autosave.hurry();
  document.addEventListener("visibilitychange", hurry, { signal });
  globalThis.addEventListener("pagehide", hurry, { signal });
  globalThis.addEventListener("online", hurry, { signal });
  globalThis.addEventListener(
    "beforeunload",
    (event) => {
      if (autosave.isUnsaved) {
        hurry();
        event.preventDefault();
      }
    },
    { signal },
  );
  return () => {
    listeners.abort();
    hurry();
  };
}
