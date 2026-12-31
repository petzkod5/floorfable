import { distance, edgesOf, spotBetween } from "../plan/geometry.ts";
import type { Segment, Spot } from "../plan/geometry.ts";
import type { Wall } from "../plan/model.ts";
import { away } from "../plan/path.ts";
import { directionOf, distanceToWall } from "../plan/walls.ts";
import { signedArea } from "./cut.ts";
import { isFloorAt } from "./level.ts";
import type { Hole, LevelShape } from "./level.ts";
import { heightOn } from "./ramps.ts";
import type { HouseStair } from "./stairs.ts";

export type Side = Segment & { outward: Spot; hole: Hole };
type IsWanted = (spot: Spot, side: Side) => boolean;

const STEP = 0.1;
const JUST_OUTSIDE = 0.08;
const BESIDE_A_WALL = 0.2;
const SHORTEST_RAIL = 0.25;
const NEARLY_ACROSS = 0.5;

export function openEdges(level: LevelShape): Segment[] {
  return level.holes.flatMap((hole) =>
    findRuns(
      sidesOf(hole).filter((_, index) => !hole.walledSides.includes(index)),
      (spot, { outward }) => isOpen(level, spot, outward),
    ),
  );
}

export function railedEdges(level: LevelShape, stairs: HouseStair[]): Side[] {
  const ramps = stairs.filter(({ bottom }) => bottom === level.base).flatMap((stair) => stair.ramps);
  const isRailed: IsWanted = (spot, { outward }) =>
    isOpen(level, spot, outward) &&
    ramps.every((ramp) => heightOn(ramp, spot) === null) &&
    !level.placed.walls.some(
      (wall) => runsAlong(wall, outward) && distanceToWall(spot, wall) < wall.thickness / 2 + BESIDE_A_WALL,
    );
  return level.holes
    .filter(({ hasRail }) => hasRail)
    .flatMap((hole) =>
      findRuns(
        sidesOf(hole).filter((_, index) => index !== hole.exit),
        isRailed,
      ),
    )
    .filter(({ start, end }) => distance(start, end) > SHORTEST_RAIL);
}

function runsAlong(wall: Wall, outward: Spot): boolean {
  const { x, z } = directionOf(wall);
  return Math.abs(x * outward.x + z * outward.z) < NEARLY_ACROSS;
}

function isOpen(level: LevelShape, spot: Spot, outward: Spot): boolean {
  return isFloorAt(level, away(spot, outward, JUST_OUTSIDE));
}

function sidesOf(hole: Hole): Side[] {
  const { corners } = hole;
  const turn = signedArea(corners) > 0 ? 1 : -1;
  return edgesOf(corners).map(({ start, end }) => {
    const length = Math.max(distance(start, end), STEP);
    const outward = { x: ((end.z - start.z) / length) * turn, z: ((start.x - end.x) / length) * turn };
    return { start, end, outward, hole };
  });
}

function findRuns(sides: Side[], isWanted: IsWanted): Side[] {
  return sides.flatMap((side) => {
    const steps = Math.max(1, Math.round(distance(side.start, side.end) / STEP));
    const runs: { from: number; to: number }[] = [];
    for (let step = 0; step < steps; step++) {
      const last = runs.at(-1);
      if (!isWanted(spotBetween(side.start, side.end, (step + 0.5) / steps), side)) {
        continue;
      }
      if (last?.to === step) {
        last.to = step + 1;
      } else {
        runs.push({ from: step, to: step + 1 });
      }
    }
    return runs.map(({ from, to }) => ({
      ...side,
      start: spotBetween(side.start, side.end, from / steps),
      end: spotBetween(side.start, side.end, to / steps),
    }));
  });
}
