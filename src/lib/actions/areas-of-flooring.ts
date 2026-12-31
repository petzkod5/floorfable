import { findFaultOnFloor } from "../draw/area-on-floor.ts";
import { shiftBy } from "../draw/free-place.ts";
import { withContent } from "../home/home.ts";
import type { Home } from "../home/home.ts";
import { areasOn } from "../house/areas-on.ts";
import type { Level } from "../house/level.ts";
import { putArea } from "../plan/flooring/areas.ts";
import { haveSameFlooring } from "../plan/flooring/flooring.ts";
import type { FloorArea } from "../plan/flooring/flooring.ts";
import type { Spot } from "../plan/geometry.ts";
import { refuse } from "./action.ts";
import type { HomeOutcome, Refused } from "./action.ts";
import { findLevel } from "./find.ts";

export function findArea(
  home: Home,
  storey: number,
  id: string,
): Refused | { refusal: null; level: Level; area: FloorArea } {
  const found = findLevel(home, storey);
  if (found.refusal) {
    return found;
  }
  const areas = areasOn(found.level, home.flooring);
  const area = areas.find((one) => one.id === id);
  const known = areas.map((one) => one.id).join(", ") || "no areas";
  return area
    ? { refusal: null, level: found.level, area }
    : refuse(`There's no area of flooring with the id ${id} on ${found.level.name}. It has ${known}.`);
}

export function findFault(level: Level, corners: Spot[]): Refused | null {
  const fault = findFaultOnFloor(level, corners);
  return fault === null ? null : refuse(fault);
}

export function changeTo(
  home: Home,
  { level, area, words }: { level: Level; area: FloorArea; words: string },
): HomeOutcome {
  const { x, z: down } = level.shift;
  const own = { ...area, corners: shiftBy(area.corners, { x: -x, z: -down }) };
  const flooring = putArea(home.flooring, own);
  return {
    refusal: null,
    home: haveSameFlooring(flooring, home.flooring) ? home : withContent(home, { ...home, flooring }),
    change: { words, storey: area.storey, ids: [area.id] },
  };
}
