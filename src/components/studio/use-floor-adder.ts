import { AppError } from "../app-error.ts";
import { requireRoom } from "../fables/fables-api.ts";
import type { Building, Home } from "./home.ts";
import type { FloorReader } from "./readings/read-floors.ts";
import type { WaitingHomes } from "./readings/use-waiting-homes.ts";
import type { LatestJob } from "./use-latest-job.ts";
import type { LeaveHome } from "./use-leave-home.ts";
import type { ShownHome } from "./use-shown-home.ts";

type Addition = { words: string; source: Building; join: (now: Home) => Home };
export type FloorAdderOptions = {
  ownerId: string;
  shownHome: ShownHome;
  job: LatestJob;
  leaveHome: LeaveHome;
  waiting: WaitingHomes;
};
type FloorAdder = {
  findReader: (building: Building | null, signal: AbortSignal) => Promise<FloorReader>;
  add: (addition: Addition, signal: AbortSignal) => Promise<void>;
  tellMissing: (missing: string | null) => Promise<void>;
};

export function useFloorAdder({ ownerId, shownHome, job, leaveHome, waiting }: FloorAdderOptions): FloorAdder {
  const { latest, fableForReading, editFromAbove, openHome } = shownHome;

  return {
    findReader: async (building, signal) => {
      const isForOther = building !== null && latest().id !== building.id;
      const fable = isForOther ? { id: building.fableId, isSaved: false } : fableForReading();
      if (!fable.isSaved) {
        await requireRoom(ownerId, signal);
      }
      return { ownerId, fableId: fable.id, ...job.watchFor(signal) };
    },
    add: async ({ words, source, join }, signal) => {
      if (latest().id === source.id) {
        editFromAbove({ words, storey: null, apply: join });
      } else if ((await leaveHome(signal)) !== "stay") {
        openHome({ home: join(latest()), saved: null, newId: source.fableId });
      }
    },
    tellMissing: async (missing) => {
      if (missing !== null && !(await waiting.refresh())) {
        throw new AppError(missing);
      }
    },
  };
}
