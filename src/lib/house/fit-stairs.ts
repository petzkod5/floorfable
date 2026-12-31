import { itemAt } from "../item-at.ts";
import type { Box } from "../plan/box.ts";
import { inFrame } from "../plan/geometry.ts";
import type { Wall } from "../plan/model.ts";
import { closedSides, sidesOf, stretch, wallsBeside } from "./beside-lane.ts";
import type { Side } from "./beside-lane.ts";
import { isHalfLanding, isLanding } from "./ramps.ts";
import type { Ramp } from "./ramps.ts";

export const INTO_WALL = 0.002;
const BETWEEN_LANES = 0.1;

export function fitBetweenWalls(ramps: Ramp[], walls: Wall[]): Ramp[] {
  return ramps.map((ramp, index) => {
    const lane = isLanding(ramp) ? ramp : keepToLane(ramp, ramps, index);
    let { box } = lane;
    for (const side of closedSides(lane, ramps[index - 1], ramps[index + 1])) {
      box = reachWall({ ...side, box }, walls);
    }
    return { ...ramp, box };
  });
}

function keepToLane(flight: Ramp, ramps: Ramp[], index: number): Ramp {
  const next = isHalfLanding(ramps, index + 1) ? ramps[index + 2] : undefined;
  const last = isHalfLanding(ramps, index - 1) ? ramps[index - 2] : undefined;
  const lower = next ? meetHalfway(flight, next) : flight;
  return last ? meetHalfway(lower, last) : lower;
}

function meetHalfway(flight: Ramp, other: Ramp): Ramp {
  const { box } = flight;
  const { z: aside } = inFrame(other.box.at, box.at, box.along);
  const way = itemAt(sidesOf(box), aside > 0 ? 0 : 1);
  const middle = (Math.abs(aside) + (box.depth - other.box.depth) / 2) / 2;
  return { ...flight, box: stretch(box, way, middle - BETWEEN_LANES / 2 - box.depth / 2) };
}

function reachWall(side: Side, walls: Wall[]): Box {
  const gaps = wallsBeside(side, walls).map(({ gap }) => gap);
  return gaps.length === 0 ? side.box : stretch(side.box, side.way, Math.min(...gaps) + INTO_WALL);
}
