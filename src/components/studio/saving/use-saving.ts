import { useEffect, useRef, useState } from "react";

import { noteShownFable } from "../../crash/crashed-fables.ts";
import { createSampleHome } from "../home.ts";
import type { Home } from "../home.ts";
import { Autosave } from "./autosave.ts";
import { sendSave } from "./send-save.ts";
import { differs, titleOf } from "./work.ts";
import type { Work } from "./work.ts";

export type Leaving = "saved" | "left" | "stay";
export type Question = { title: string; answer: (leaving: Leaving) => void };
export type Saving = {
  autosave: Autosave<Work>;
  question: Question | null;
  leave: (job?: AbortSignal) => Promise<Leaving>;
};

const FIRST_VIEW: Work["view"] = { units: "ft", sun: { on: false, settings: null } };

let firstHome: Home | null = null;

export function useSaving(ownerId: string): Saving {
  const [saving, setSaving] = useState(() => startSaving(ownerId));
  const { autosave } = saving;

  useEffect(() => saveWhenItMatters(autosave), [autosave]);

  useEffect(() => followShownFable(autosave), [autosave]);

  const latest = useRef<AbortController | null>(null);

  async function ask(signal: AbortSignal): Promise<Leaving> {
    const { promise, resolve: answer } = Promise.withResolvers<Leaving>();
    const stopWatching = autosave.subscribe(() => {
      if (autosave.isSettled) {
        answer("saved");
      }
    });
    signal.addEventListener("abort", () => answer("stay"), { once: true });
    const question = { title: titleOf(autosave.work.home), answer };
    setSaving({ autosave, question });
    const leaving = await promise;
    stopWatching();
    setSaving((now) => (now.question === question ? { autosave, question: null } : now));
    return leaving;
  }

  async function leave(job?: AbortSignal): Promise<Leaving> {
    latest.current?.abort();
    const replaced = new AbortController();
    latest.current = replaced;
    const isSaved = await autosave.finish();
    job?.throwIfAborted();
    if (replaced.signal.aborted) {
      return "stay";
    }
    return isSaved ? "saved" : ask(job ? AbortSignal.any([job, replaced.signal]) : replaced.signal);
  }

  return { ...saving, leave };
}

function startSaving(ownerId: string): Pick<Saving, "autosave" | "question"> {
  firstHome ??= createSampleHome();
  const sample = { home: firstHome, view: FIRST_VIEW };
  const autosave = new Autosave<Work>(sample, { send: async (save) => sendSave(ownerId, save), differs });
  return { autosave, question: null };
}

function followShownFable(autosave: Autosave<Work>): () => void {
  const note = (): void => noteShownFable(autosave.getState().fableId);
  note();
  return autosave.subscribe(note);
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
