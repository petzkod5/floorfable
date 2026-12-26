import { WHILE_OPENING } from "./patience.ts";
import type { Saving } from "./saving/use-saving.ts";
import { differs } from "./saving/work.ts";
import type { View } from "./saving/work.ts";
import { homeFromFable, loadFable, viewFromFable } from "./stored-home.ts";
import type { LoadedFable } from "./stored-home.ts";
import type { HomesControl } from "./use-homes.ts";
import { useLeaveHome } from "./use-leave-home.ts";
import type { LeaveHome } from "./use-leave-home.ts";

type FableOpenerOptions = HomesControl & {
  ownerId: string;
  saving: Saving;
  onRestore: (id: string, view: View) => void;
};
type OpeningSteps = { leaveHome: LeaveHome; load: () => Promise<LoadedFable>; autosave: Saving["autosave"] };
export type FableOpener = { open: (id: string) => void; loadNewer: (id: string) => void };

const OPENING = { task: "Opening your Fable", patience: WHILE_OPENING, pictures: [] };

export function useFableOpener(options: FableOpenerOptions): FableOpener {
  const { ownerId, saving, shownHome, job, onRestore } = options;
  const { openHome, setBuilding, createUrl } = shownHome;
  const { autosave } = saving;
  const leaveHome = useLeaveHome(saving, job);

  function show(loaded: LoadedFable): void {
    const { id, revision } = loaded.fable;
    const home = homeFromFable(loaded, createUrl);
    const view = viewFromFable(loaded.fable);
    onRestore(id, view);
    openHome({ home, saved: { id, revision, view } });
    setBuilding(null);
  }

  function open(id: string): void {
    void job.run(async (signal) => {
      const load = async (): Promise<LoadedFable> => {
        job.report(OPENING);
        return loadFable(id, ownerId, signal);
      };
      const loaded = await loadOnceSaved({ leaveHome, load, autosave }, signal);
      if (loaded) {
        show(loaded);
      }
    });
  }

  function loadNewer(id: string): void {
    void job.run(async (signal) => {
      job.report(OPENING);
      show(await loadFable(id, ownerId, signal));
    });
  }

  return { open, loadNewer };
}

async function loadOnceSaved(steps: OpeningSteps, signal: AbortSignal): Promise<LoadedFable | null> {
  const { leaveHome, load, autosave } = steps;
  const leaving = await leaveHome(signal);
  if (leaving === "stay") {
    return null;
  }
  const before = autosave.work;
  const loaded = await load();
  const isChanged = leaving === "saved" && differs(before, autosave.work, "settled");
  return isChanged ? loadOnceSaved(steps, signal) : loaded;
}
