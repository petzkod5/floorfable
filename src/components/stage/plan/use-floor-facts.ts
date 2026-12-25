import { useMemo } from "react";

import type { Climb } from "../../../lib/house/climbs.ts";
import { floorToArrange } from "../../../lib/house/floor-to-arrange.ts";
import type { House } from "../../../lib/house/house.ts";
import type { Level } from "../../../lib/house/level.ts";
import { sightlinesOf } from "../../../lib/house/sight.ts";
import type { Sightlines } from "../../../lib/house/sight.ts";
import { groundsOf } from "../../../lib/house/walk-house.ts";
import type { Grounds } from "../../../lib/house/walk-house.ts";
import type { FloorToArrange } from "../../../lib/plan/furniture/arrange.ts";
import type { ShownPiece } from "../../../lib/plan/furniture/catalog.ts";
import type { Units } from "../../../lib/plan/units.ts";
import type { OnPlan } from "./name-places.ts";
import { busySpotsIn, nameRooms } from "./named-rooms.ts";

type Shown = { house: House; level: Level; pieces: ShownPiece[][]; climbs: Climb[]; units: Units };
type FloorFacts = { floor: FloorToArrange; grounds: Grounds; sightlines: Sightlines; toName: OnPlan };

export function useFloorFacts({ house, level, pieces, climbs, units }: Shown): FloorFacts {
  return {
    floor: useMemo(() => floorToArrange(house, level), [house, level]),
    grounds: useMemo(() => groundsOf(house, pieces), [house, pieces]),
    sightlines: useMemo(() => sightlinesOf(level), [level]),
    toName: useMemo(
      () => ({ rooms: nameRooms(level, units), busy: busySpotsIn(level, climbs) }),
      [level, units, climbs],
    ),
  };
}
