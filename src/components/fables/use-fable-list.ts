import { useEffect, useEffectEvent, useState } from "react";

import type { FableSummary } from "../../lib/fable.ts";
import { AppError } from "../app-error.ts";
import { SignedOutError } from "../signed-out-error.ts";
import { requestFables } from "./fables-api.ts";

type LoadedFables = { status: "ready"; fables: FableSummary[] } | { status: "failed" | "signed-out"; fables: [] };
type LoadedList = { status: "loading" | "ready" | "failed"; fables: FableSummary[]; loadedFor: string | null };
export type FableList = Pick<LoadedList, "status" | "fables"> & { isUpdating: boolean; drop: (id: string) => void };
export type FableListOptions = {
  ownerId: string;
  reloadKey: string;
  wasSignedOut: boolean;
  onLoaded: (fables: FableSummary[]) => void;
  onSignedOut: () => void;
};

const RETURN_CHECK_MS = 10_000;

export function useFableList(options: FableListOptions): FableList {
  const { ownerId, reloadKey, wasSignedOut, onLoaded, onSignedOut } = options;
  const [list, setList] = useState<LoadedList>({ status: "loading", fables: [], loadedFor: null });

  const accept = useEffectEvent(({ status, fables }: LoadedFables, loadedFor: string): void => {
    if (status === "signed-out") {
      onSignedOut();
      return;
    }
    setList((now) =>
      status === "failed" && now.status === "ready" ? { ...now, loadedFor } : { status, fables, loadedFor },
    );
    if (status === "ready") {
      onLoaded(fables);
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
    const loadIfSeen = (): void => {
      if (!document.hidden) {
        void load();
      }
    };
    void load();
    document.addEventListener("visibilitychange", loadIfSeen, { signal });
    globalThis.addEventListener("focus", loadIfSeen, { signal });
    const timer = wasSignedOut ? setInterval(loadIfSeen, RETURN_CHECK_MS) : undefined;
    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, [ownerId, reloadKey, wasSignedOut]);

  return {
    status: list.status,
    fables: list.fables,
    isUpdating: list.loadedFor !== reloadKey,
    drop: (id) => setList((now) => ({ ...now, fables: now.fables.filter((fable) => fable.id !== id) })),
  };
}

async function loadFables(ownerId: string, signal: AbortSignal): Promise<LoadedFables> {
  try {
    return { status: "ready", fables: await requestFables(ownerId, signal) };
  } catch (error) {
    if (error instanceof SignedOutError) {
      return { status: "signed-out", fables: [] };
    }
    if (!(error instanceof AppError)) {
      console.error(error);
    }
    return { status: "failed", fables: [] };
  }
}
