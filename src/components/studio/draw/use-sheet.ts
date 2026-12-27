import { useMemo } from "react";

import { sketchOfLevel } from "../../../lib/draw/redraw-floors.ts";
import { EMPTY_SKETCH } from "../../../lib/draw/sketch.ts";
import { roomIdsOf } from "../../../lib/home/room-ids.ts";
import { isStarter } from "../../../lib/home/starter-home.ts";
import type { RoomKind } from "../../../lib/plan/schema.ts";
import type { Home } from "../home.ts";
import type { Sheet } from "./edit-for-draft.ts";
import { useNewFloor } from "./use-new-floor.ts";
import type { FloorStarter } from "./use-new-floor.ts";

type SheetControl = { sheet: Sheet | null; starter: FloorStarter };

export function useSheet(home: Home, kind: RoomKind, isDrawing: boolean): SheetControl {
  const { newFloor, ...starter } = useNewFloor(home, isDrawing);
  const { house, shown } = home;
  const level = shown === null ? undefined : house.levels[shown];
  const floor = newFloor?.storey ?? level?.storey;
  const traced = house.levels.findLast(({ storey }) => floor !== undefined && storey < floor) ?? null;
  const isEmpty = newFloor !== null || isStarter(home);
  const sketch = useMemo(() => (level && !isEmpty ? sketchOfLevel(level) : EMPTY_SKETCH), [level, isEmpty]);
  const sheet = useMemo(() => {
    if (!isDrawing || !level || floor === undefined) {
      return null;
    }
    return {
      floor,
      sketch,
      ids: newFloor ? [] : roomIdsOf(level.placed.rooms),
      isEmpty,
      newFloor,
      traced: traced ?? (newFloor && level),
      kind,
    };
  }, [isDrawing, level, sketch, floor, traced, isEmpty, newFloor, kind]);
  return { sheet, starter };
}
