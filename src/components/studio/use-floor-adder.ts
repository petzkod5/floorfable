import { asReadFloor } from "../../lib/home/read-floors.ts";
import { AppError } from "../app-error.ts";
import { requireRoom } from "../fables/fables-api.ts";
import { findFloorDrawnIn, joinFloors } from "./home.ts";
import type { Building, HomeFloor } from "./home.ts";
import type { FloorReader } from "./readings/read-floors.ts";
import type { LatestJob } from "./use-latest-job.ts";
import type { LeaveHome } from "./use-leave-home.ts";
import type { ShownHome } from "./use-shown-home.ts";

type Addition = { floors: HomeFloor[]; source: Building; isWhole: boolean };
export type FloorAdderOptions = { ownerId: string; shownHome: ShownHome; job: LatestJob; leaveHome: LeaveHome };
type FloorAdder = {
  findReader: (homeId: string, signal: AbortSignal) => Promise<FloorReader>;
  add: (addition: Addition, signal: AbortSignal) => Promise<void>;
};

export function useFloorAdder({ ownerId, shownHome, job, leaveHome }: FloorAdderOptions): FloorAdder {
  const { latest, idForReading, addFloors, openHome } = shownHome;

  return {
    findReader: async (homeId, signal) => {
      const fableId = latest().id === homeId ? idForReading() : null;
      if (fableId === null) {
        await requireRoom(ownerId, signal);
      }
      return { ownerId, fableId, ...job.watchFor(signal) };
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
        openHome({ home: isWhole ? { ...home, shown: null } : home, saved: null });
      }
    },
  };
}
