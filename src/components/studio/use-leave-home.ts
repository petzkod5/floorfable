import { WHILE_OPENING } from "./patience.ts";
import type { Leaving, Saving } from "./saving/use-saving.ts";
import type { LatestJob } from "./use-latest-job.ts";

export type LeaveHome = (signal: AbortSignal) => Promise<Leaving>;

export function useLeaveHome({ autosave, leave }: Saving, { report }: LatestJob): LeaveHome {
  return async (signal) => {
    if (autosave.isUnsaved) {
      report({
        task: `Saving ${autosave.work.home.title} first`,
        patience: WHILE_OPENING,
        pictures: [],
      });
    }
    return leave(signal);
  };
}
