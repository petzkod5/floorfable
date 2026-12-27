import { useMemo } from "react";

import { sketchOfLevel } from "../../../lib/draw/redraw-floors.ts";
import { EMPTY_SKETCH } from "../../../lib/draw/sketch.ts";
import { roomIdsOf } from "../../../lib/home/room-ids.ts";
import { isStarter } from "../../../lib/home/starter-home.ts";
import type { RoomKind } from "../../../lib/plan/schema.ts";
import type { Home } from "../home.ts";
import type { Sheet } from "./edit-for-draft.ts";

export function useSheet(home: Home, kind: RoomKind): Sheet | null {
  const { house, shown } = home;
  const level = shown === null ? undefined : house.levels[shown];
  const isEmpty = isStarter(home);
  return useMemo(
    () =>
      level
        ? {
            floor: level.storey,
            sketch: isEmpty ? EMPTY_SKETCH : sketchOfLevel(level),
            ids: roomIdsOf(level.placed.rooms),
            isEmpty,
            kind,
          }
        : null,
    [level, isEmpty, kind],
  );
}
