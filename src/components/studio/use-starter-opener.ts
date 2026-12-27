import { createStarterHome } from "../../lib/home/starter-home.ts";
import type { Saving } from "./saving/use-saving.ts";
import type { HomesControl } from "./use-homes.ts";
import { useLeaveHome } from "./use-leave-home.ts";

type StarterOpenerOptions = Pick<HomesControl, "shownHome" | "job"> & { saving: Saving; onStarted: () => void };

export function useStarterOpener({ shownHome, job, saving, onStarted }: StarterOpenerOptions): () => void {
  const leaveHome = useLeaveHome(saving, job);
  return () => {
    void job.run(async (signal) => {
      if ((await leaveHome(signal)) !== "stay") {
        shownHome.openHome({ home: { ...createStarterHome(), shown: 0 }, saved: null, isUnkept: true });
        shownHome.setBuilding(null);
        onStarted();
      }
    });
  };
}
