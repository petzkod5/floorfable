import { useEffect, useEffectEvent, useState } from "react";

import type { FableSummary } from "../../lib/fable.ts";
import { AppError } from "../app-error.ts";
import { SignedOutError } from "../signed-out-error.ts";
import { whenSeenAgain } from "../when-seen-again.ts";
import { requestFables } from "./fables-api.ts";

type LoadedList = { fables: FableSummary[]; loadedFor: string | null };
export type FableList = Pick<LoadedList, "fables"> & { isUpdating: boolean; drop: (id: string) => void };
export type FableListOptions = {
  ownerId: string;
  first: FableSummary[];
  reloadKey: string;
  wasSignedOut: boolean;
  onLoaded: (fables: FableSummary[]) => void;
  onSignedOut: () => void;
};

const RETURN_CHECK_MS = 10_000;

export function useFableList(options: FableListOptions): FableList {
  const { ownerId, first, reloadKey, wasSignedOut, onLoaded, onSignedOut } = options;
  const [list, setList] = useState<LoadedList>({ fables: first, loadedFor: null });

  const accept = useEffectEvent((loaded: FableSummary[] | "failed" | "signed-out", loadedFor: string): void => {
    if (loaded === "signed-out") {
      onSignedOut();
    } else if (loaded === "failed") {
      setList((now) => ({ ...now, loadedFor }));
    } else {
      setList({ fables: loaded, loadedFor });
      onLoaded(loaded);
    }
  });

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function load(): Promise<void> {
      const loaded = await loadFables(ownerId, signal);
      if (!signal.aborted) {
        accept(loaded, reloadKey);
      }
    }
    void load();
    const loadIfSeen = whenSeenAgain(load, signal);
    const timer = wasSignedOut ? setInterval(loadIfSeen, RETURN_CHECK_MS) : undefined;
    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, [ownerId, reloadKey, wasSignedOut]);

  return {
    fables: list.fables,
    isUpdating: list.loadedFor !== reloadKey,
    drop: (id) => setList((now) => ({ ...now, fables: now.fables.filter((fable) => fable.id !== id) })),
  };
}

async function loadFables(ownerId: string, signal: AbortSignal): Promise<FableSummary[] | "failed" | "signed-out"> {
  try {
    return await requestFables(ownerId, signal);
  } catch (error) {
    if (error instanceof SignedOutError) {
      return "signed-out";
    }
    if (!(error instanceof AppError)) {
      console.error(error);
    }
    return "failed";
  }
}
