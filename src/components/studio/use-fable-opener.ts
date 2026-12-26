import type { Fable } from "../../lib/fable.ts";
import { requestFable } from "../fables/fables-api.ts";
import { WHILE_OPENING } from "./patience.ts";
import type { Saving } from "./saving/use-saving.ts";
import { differs } from "./saving/work.ts";
import type { View } from "./saving/work.ts";
import { homeFromFable, viewFromFable } from "./stored-home.ts";
import type { HomesControl } from "./use-homes.ts";
import { useLeaveHome } from "./use-leave-home.ts";
import type { LeaveHome } from "./use-leave-home.ts";

type FableOpenerOptions = HomesControl & {
  ownerId: string;
  saving: Saving;
  onRestore: (id: string, view: View) => void;
};
type OpeningSteps = { leaveHome: LeaveHome; load: () => Promise<Fable>; autosave: Saving["autosave"] };
export type FableOpener = { open: (id: string) => void; loadNewer: (id: string) => void };

const OPENING = { task: "Opening your Fable", patience: WHILE_OPENING, pictures: [] };

export function useFableOpener(options: FableOpenerOptions): FableOpener {
  const { ownerId, saving, shownHome, job, onRestore } = options;
  const { openHome, setBuilding } = shownHome;
  const { autosave } = saving;
  const leaveHome = useLeaveHome(saving, job);

  function show(fable: Fable): void {
    const { id, revision } = fable;
    const home = homeFromFable(fable);
    const view = viewFromFable(fable);
    onRestore(id, view);
    openHome({ home, saved: { id, revision, view } });
    setBuilding(null);
  }

  function open(id: string): void {
    void job.run(async (signal) => {
      const load = async (): Promise<Fable> => {
        job.report(OPENING);
        return requestFable({ id, ownerId }, signal);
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
      show(await requestFable({ id, ownerId }, signal));
    });
  }

  return { open, loadNewer };
}

async function loadOnceSaved(steps: OpeningSteps, signal: AbortSignal): Promise<Fable | null> {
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
