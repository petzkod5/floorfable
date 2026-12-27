import { createSampleHome } from "./home.ts";
import type { Saving } from "./saving/use-saving.ts";
import type { HomesControl } from "./use-homes.ts";
import { useLeaveHome } from "./use-leave-home.ts";

type SampleOpenerOptions = Pick<HomesControl, "shownHome" | "job"> & { saving: Saving };

export function useSampleOpener({ shownHome, job, saving }: SampleOpenerOptions): () => void {
  const leaveHome = useLeaveHome(saving, job);
  return () => {
    void job.run(async (signal) => {
      if ((await leaveHome(signal)) !== "stay") {
        shownHome.openHome({ home: createSampleHome(), saved: null, isUnkept: true });
        shownHome.setBuilding(null);
      }
    });
  };
}
