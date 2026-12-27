import { createStarterHome } from "../../lib/home/starter-home.ts";
import { requireRoom } from "../fables/fables-api.ts";
import type { Saving } from "./saving/use-saving.ts";
import type { HomesControl } from "./use-homes.ts";
import { useLeaveHome } from "./use-leave-home.ts";

export type StartingWith = "assistant" | "draw";
type StarterOpenerOptions = Pick<HomesControl, "shownHome" | "job"> & {
  ownerId: string;
  saving: Saving;
  onStarted: (how: StartingWith) => void;
};

export function useStarterOpener(options: StarterOpenerOptions): (how: StartingWith) => void {
  const { ownerId, shownHome, job, saving, onStarted } = options;
  const leaveHome = useLeaveHome(saving, job);
  return (how) => {
    void job.run(async (signal) => {
      await requireRoom(ownerId, signal);
      if ((await leaveHome(signal)) !== "stay") {
        const home = { ...createStarterHome(), shown: 0 };
        shownHome.openHome({ home, saved: null, isUnkept: true, isPlanFirst: how === "draw" });
        shownHome.setBuilding(null);
        onStarted(how);
      }
    });
  };
}
