import { useEffect, useMemo, useSyncExternalStore } from "react";

import type { Taste } from "../../../lib/design/taste.ts";
import { TasteDesk } from "./taste-desk.ts";
import type { TasteState } from "./taste-desk.ts";

type TasteOptions = { fableId: string | null; isWanted: boolean; ownerId: string; onSignedOut: () => void };
export type TasteControl = TasteState & {
  change: (answers: Partial<Taste>) => void;
  noteDesigned: (taste: Taste) => void;
  finish: () => Promise<boolean>;
  tryAgain: () => void;
};

export function useTaste({ fableId, isWanted, ownerId, onSignedOut }: TasteOptions): TasteControl {
  const desk = useMemo(() => new TasteDesk(fableId ?? "", { ownerId, onSignedOut }), [fableId, ownerId, onSignedOut]);
  const state = useSyncExternalStore(desk.subscribe, desk.getState, desk.getState);
  const isReady = fableId !== null && isWanted;

  useEffect(() => {
    if (isReady && desk.getState().status === "loading") {
      void desk.load();
    }
  }, [desk, isReady]);

  useEffect(() => {
    const hurry = (): void => {
      void desk.finish();
    };
    globalThis.addEventListener("pagehide", hurry);
    return () => {
      globalThis.removeEventListener("pagehide", hurry);
      hurry();
    };
  }, [desk]);

  return {
    ...state,
    change: (answers) => desk.change({ answers: { ...desk.getState().profile.answers, ...answers } }),
    noteDesigned: (designedWith) => desk.change({ designedWith }),
    finish: async () => desk.finish(),
    tryAgain: () => {
      void desk.load();
    },
  };
}
