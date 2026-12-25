import { requireRoom } from "../fables/fables-api.ts";
import type { Reader } from "./floor-reading.ts";
import type { Building, Home } from "./home.ts";
import type { LeaveHome } from "./use-leave-home.ts";
import type { ShownHome } from "./use-shown-home.ts";

type Addition = { words: string; source: Building; join: (now: Home) => Home };
export type FloorAdderOptions = { ownerId: string; shownHome: ShownHome; leaveHome: LeaveHome };
type FloorAdder = {
  findReader: (homeId: string, signal: AbortSignal) => Promise<Reader>;
  add: (addition: Addition, signal: AbortSignal) => Promise<void>;
};

export function useFloorAdder({ ownerId, shownHome, leaveHome }: FloorAdderOptions): FloorAdder {
  const { latest, idForReading, editFromAbove, openFromAbove } = shownHome;

  return {
    findReader: async (homeId, signal) => {
      const fableId = latest().id === homeId ? idForReading() : null;
      if (fableId === null) {
        await requireRoom(ownerId, signal);
      }
      return { ownerId, fableId, signal };
    },
    add: async ({ words, source, join }, signal) => {
      if (latest().id === source.id) {
        editFromAbove({ words, storey: null, apply: join });
      } else if ((await leaveHome(signal)) !== "stay") {
        openFromAbove({ home: join(latest()), saved: null });
      }
    },
  };
}
