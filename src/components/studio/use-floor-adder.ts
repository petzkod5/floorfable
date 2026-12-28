import { asReadFloor } from "../../lib/home/read-floors.ts";
import { AppError } from "../app-error.ts";
import { requireRoom } from "../fables/fables-api.ts";
import { findFloorDrawnIn, joinFloors } from "./home.ts";
import type { Building, HomeFloor } from "./home.ts";
import type { FloorReader } from "./readings/read-floors.ts";
import type { WaitingHomes } from "./readings/use-waiting-homes.ts";
import type { LatestJob } from "./use-latest-job.ts";
import type { LeaveHome } from "./use-leave-home.ts";
import type { ShownHome } from "./use-shown-home.ts";

type Addition = { floors: HomeFloor[]; source: Building; isWhole: boolean };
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
  const { latest, fableForReading, addFloors, openHome } = shownHome;

  return {
    findReader: async (building, signal) => {
      const isForOther = building !== null && latest().id !== building.id;
      const fable = isForOther ? { id: building.fableId, isSaved: false } : fableForReading();
      if (!fable.isSaved) {
        await requireRoom(ownerId, signal);
      }
      return { ownerId, fableId: fable.id, ...job.watchFor(signal) };
    },
    add: async ({ floors, source, isWhole }, signal) => {
      if (latest().id === source.id) {
        const input = { floors: floors.map((floor) => asReadFloor(floor)) };
        const refusal = addFloors(
          { name: "add-read-floors", input, ...(isWhole && { words: "built the whole home" }) },
          (now) => (isWhole ? null : findFloorDrawnIn(now, floors.at(-1)?.picture)),
        );
        if (refusal) {
          throw new AppError(refusal.message);
        }
      } else if ((await leaveHome(signal)) !== "stay") {
        const home = joinFloors(latest(), source, floors);
        openHome({ home: isWhole ? { ...home, shown: null } : home, saved: null, newId: source.fableId });
      }
    },
    tellMissing: async (missing) => {
      if (missing !== null && !(await waiting.refresh())) {
        throw new AppError(missing);
      }
    },
  };
}
