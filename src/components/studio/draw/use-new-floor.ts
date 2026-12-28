import { useState } from "react";

import type { Home } from "../home.ts";
import type { NewFloor } from "./edit-for-draft.ts";

type Begun = { home: string; from: number; floor: NewFloor };
export type FloorStarter = { beginFloor: (floor: NewFloor) => void; dropFloor: () => void };
type NewFloorControl = FloorStarter & { newFloor: NewFloor | null };

export function useNewFloor({ id, house: { levels }, shown }: Home, isDrawing: boolean): NewFloorControl {
  const [begun, setBegun] = useState<Begun | null>(null);
  const from = levels[shown ?? -1]?.storey;
  const isStillWanted =
    isDrawing &&
    begun?.home === id &&
    begun.from === from &&
    !levels.some(({ storey }) => storey === begun.floor.storey);
  if (begun && !isStillWanted) {
    setBegun(null);
  }
  return {
    newFloor: isStillWanted ? begun.floor : null,
    beginFloor: (floor) => {
      if (from !== undefined) {
        setBegun({ home: id, from, floor });
      }
    },
    dropFloor: () => setBegun(null),
  };
}
