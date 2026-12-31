import { useState } from "react";

import type { Fable } from "../../lib/fable.ts";
import type { WaitingHome } from "../../lib/readings.ts";
import { AppError } from "../app-error.ts";
import { requestFable } from "../fables/fables-api.ts";
import { loadOnceSaved } from "./load-once-saved.ts";
import { OPENING } from "./patience.ts";
import type { Saving } from "./saving/use-saving.ts";
import { differs } from "./saving/work.ts";
import type { View } from "./saving/work.ts";
import { workFromFable } from "./stored-home.ts";
import { useArrival } from "./use-arrival.ts";
import type { HomesControl } from "./use-homes.ts";
import { useLeaveHome } from "./use-leave-home.ts";
import { useReadingOpener } from "./use-reading-opener.ts";
import { useSampleOpener } from "./use-sample-opener.ts";
import { useStarterOpener } from "./use-starter-opener.ts";
import type { StartingWith } from "./use-starter-opener.ts";

type FableOpenerOptions = HomesControl & {
  ownerId: string;
  saving: Saving;
  wanted: string | null;
  onRestore: (id: string, view: View) => void;
  onMissed: () => void;
  onStarted: (how: StartingWith) => void;
};
export type FableOpener = {
  open: (id: string) => void;
  tryToOpen: (id: string) => Promise<boolean>;
  openSample: () => void;
  startWithAssistant: () => void;
  startFromScratch: () => void;
  isArriving: boolean;
  loadNewer: (id: string) => void;
  openWaiting: (home: WaitingHome) => void;
  isLoadingNewer: boolean;
};

const CHANGED_MEANWHILE =
  "You changed this home while the other version was loading. Your changes are still here, so choose again.";

export function useFableOpener(options: FableOpenerOptions): FableOpener {
  const { ownerId, saving, shownHome, job, wanted, onRestore, onMissed } = options;
  const { openHome, setBuilding } = shownHome;
  const { autosave } = saving;
  const leaveHome = useLeaveHome(saving, job);
  const [isLoadingNewer, setIsLoadingNewer] = useState(false);

  const start = useStarterOpener(options);
  const openWaiting = useReadingOpener({ ...options, show });

  function show(fable: Fable): void {
    const { id, revision } = fable;
    const { home, view } = workFromFable(fable);
    onRestore(id, view);
    openHome({ home, saved: { id, revision, view } });
    setBuilding(null);
  }

  async function open(id: string): Promise<boolean> {
    await job.run(async (signal) => {
      const load = async (): Promise<Fable> => {
        job.report(OPENING);
        return requestFable({ id, ownerId }, signal);
      };
      const loaded = await loadOnceSaved({ leaveHome, load, autosave }, signal);
      if (loaded) {
        show(loaded);
      }
    });
    return autosave.getState().fableId === id;
  }

  async function loadNewer(id: string): Promise<void> {
    await job.run(async (signal) => {
      const before = autosave.work;
      job.report(OPENING);
      setIsLoadingNewer(true);
      const loaded = await requestFable({ id, ownerId }, signal);
      if (differs(before, autosave.work, "settled")) {
        throw new AppError(CHANGED_MEANWHILE);
      }
      show(loaded);
    });
    setIsLoadingNewer(false);
  }

  return {
    open: (id) => {
      void open(id);
    },
    tryToOpen: open,
    openSample: useSampleOpener(options),
    startWithAssistant: () => start("assistant"),
    startFromScratch: () => start("draw"),
    isArriving: useArrival({ wanted, open, onMissed }),
    loadNewer: (id) => {
      void loadNewer(id);
    },
    openWaiting,
    isLoadingNewer,
  };
}
