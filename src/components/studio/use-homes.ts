import type { Picture } from "../../lib/picture.ts";
import type { Building, FloorChoice } from "./home.ts";
import { useWaitingHomes } from "./readings/use-waiting-homes.ts";
import type { WaitingHomes } from "./readings/use-waiting-homes.ts";
import type { Saving } from "./saving/use-saving.ts";
import { useFloorReader } from "./use-floor-reader.ts";
import { useLatestJob } from "./use-latest-job.ts";
import type { LatestJob } from "./use-latest-job.ts";
import { useLeaveHome } from "./use-leave-home.ts";
import { useReadingAgain } from "./use-reading-again.ts";
import { useShownHome } from "./use-shown-home.ts";
import type { ShownHome } from "./use-shown-home.ts";
import { useUploader } from "./use-uploader.ts";

export type Homes = Omit<ShownHome, "addFloors" | "setBuilding" | "createUrl" | "fableForReading" | "comeIn"> &
  Pick<LatestJob, "progress" | "problem" | "reminders" | "cancel" | "clearProblem"> & {
    waiting: WaitingHomes;
    upload: (files: File[]) => void;
    pick: (choice: FloorChoice) => void;
    readAll: (building: Building) => void;
    readAgain: (picture: Picture) => void;
    isPreview?: boolean;
  };

type HomesOptions = {
  ownerId: string;
  saving: Saving;
  onSignedOut: () => void;
  onFloorsFound: () => void;
  onComeIn: () => void;
};
export type HomesControl = { homes: Homes; shownHome: ShownHome; job: LatestJob };

export function useHomes({ ownerId, saving, onSignedOut, onFloorsFound, onComeIn }: HomesOptions): HomesControl {
  const shownHome = useShownHome(saving.autosave, onComeIn);
  const job = useLatestJob(onSignedOut);
  const waiting = useWaitingHomes(ownerId);
  const leaveHome = useLeaveHome(saving, job);
  const options = { ownerId, shownHome, job, leaveHome, waiting };
  const homes = {
    ...shownHome,
    ...job,
    ...useFloorReader(options),
    readAgain: useReadingAgain(options),
    upload: useUploader(options, onFloorsFound),
    waiting,
    cancel: () => {
      waiting.drop(job.progress?.reading);
      job.cancel();
    },
  };
  return { homes, shownHome, job };
}
