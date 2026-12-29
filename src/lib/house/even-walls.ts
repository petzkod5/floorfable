import type { Spot } from "../plan/geometry.ts";
import type { Wall } from "../plan/model.ts";
import { away } from "../plan/path.ts";
import { closedSides, wallsBeside } from "./beside-lane.ts";
import type { Side } from "./beside-lane.ts";
import type { Level } from "./level.ts";
import { movePlan } from "./move-plan.ts";
import type { HouseStair } from "./stairs.ts";

const SAME_WALL = 0.15;
const EVEN = 1e-4;

export function evenWalls(levels: Level[], stairs: HouseStair[]): Level[] {
  const sides = stairs
    .filter(({ isOpen, startsOutside }) => isOpen && !startsOutside)
    .flatMap(({ ramps, bottom }) =>
      ramps.flatMap((ramp, index) =>
        closedSides(ramp, ramps[index - 1], ramps[index + 1]).map((side) => ({ side, bottom })),
      ),
    );
  const storeys = levels.map(({ placed, base }) => ({ base, walls: placed.walls }));
  for (const { side, bottom } of sides) {
    const target = nearestFace(side, storeys, bottom);
    for (const storey of storeys) {
      storey.walls = storey.walls.map((wall) => bringForward(wall, side, target));
    }
  }
  return levels.map((level, index) => withWalls(level, storeys[index]?.walls ?? level.placed.walls));
}

export function withWalls(level: Level, walls: Wall[]): Level {
  if (walls.every((wall, index) => wall === level.placed.walls[index])) {
    return level;
  }
  const placed = { ...level.placed, walls };
  return { ...level, placed, plan: movePlan(placed, { x: -level.shift.x, z: -level.shift.z }) };
}

function nearestFace(side: Side, storeys: { base: number; walls: Wall[] }[], bottom: number): number | null {
  const faces = storeys.flatMap(({ base, walls }) =>
    wallsBeside(side, walls).map(({ gap }) => ({ gap, isOwn: base === bottom })),
  );
  const own = faces.find(({ isOwn }) => isOwn) ?? faces[0];
  const together = faces.filter(({ gap }) => own !== undefined && Math.abs(gap - own.gap) < SAME_WALL);
  return together.length > 1 ? Math.min(...together.map(({ gap }) => gap)) : null;
}

function bringForward(wall: Wall, side: Side, target: number | null): Wall {
  const [beside] = wallsBeside(side, [wall]);
  const by = beside && target !== null ? beside.gap - target : 0;
  if (by < EVEN || by > SAME_WALL * 2) {
    return wall;
  }
  const moved = (spot: Spot): Spot => away(spot, side.way, -by / 2);
  return { ...wall, start: moved(wall.start), end: moved(wall.end), thickness: wall.thickness + by };
}
