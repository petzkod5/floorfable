import { useEffect, useRef } from "react";

import { keepLastView } from "../fables/last-views.ts";
import { describeView } from "./last-view.ts";
import type { ViewOnShow } from "./last-view.ts";
import type { Autosave } from "./saving/autosave.ts";
import type { Work } from "./saving/work.ts";

type Keeper = { catchUp: () => void; stop: () => void };

const STILL_MS = 1000;

export function useLastView(autosave: Autosave<Work>, { house, mode, floor, poses }: ViewOnShow): () => void {
  const keeper = useRef<Keeper>(null);

  useEffect(() => {
    const next = keepView(autosave, { house, mode, floor, poses });
    keeper.current = next;
    return next.stop;
  }, [autosave, house, mode, floor, poses]);

  return () => keeper.current?.catchUp();
}

function keepView(autosave: Autosave<Work>, view: ViewOnShow): Keeper {
  const listeners = new AbortController();
  const { signal } = listeners;
  let fableId = idOf(autosave, view);
  let timer: ReturnType<typeof setTimeout> | null = null;

  function keep(): void {
    timer = null;
    const lastView = fableId === null ? null : describeView(view);
    if (fableId !== null && lastView) {
      keepLastView(fableId, lastView);
    }
  }

  function catchUp(): void {
    if (timer !== null) {
      clearTimeout(timer);
      keep();
    }
  }

  const stopFollowing = view.poses.subscribe(() => {
    clearTimeout(timer ?? undefined);
    timer = setTimeout(keep, STILL_MS);
  });
  const stopWatching = autosave.subscribe(() => {
    const isSameHome = autosave.work.home.house === view.house;
    const next = idOf(autosave, view);
    if (isSameHome && next !== fableId) {
      fableId = next;
      keep();
    }
  });
  document.addEventListener("visibilitychange", catchUp, { signal });
  globalThis.addEventListener("pagehide", catchUp, { signal });
  keep();

  return {
    catchUp,
    stop: () => {
      catchUp();
      stopFollowing();
      stopWatching();
      listeners.abort();
    },
  };
}

function idOf(autosave: Autosave<Work>, { house }: ViewOnShow): string | null {
  const { status, fableId } = autosave.getState();
  return status === "gone" || autosave.work.home.house !== house ? null : fableId;
}
