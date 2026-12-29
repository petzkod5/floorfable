import { CASING_STANDS_OUT, casingAround, roomForCasing } from "./casings.ts";
import type { CasingRoom, FrameBar } from "./casings.ts";
import { isInside } from "./geometry.ts";
import type { Spot } from "./geometry.ts";
import type { Opening, Wall } from "./model.ts";
import { spotOnFace } from "./paint/stretches.ts";
import type { Side } from "./paint/stretches.ts";
import { DOOR_TOP } from "./walls.ts";

export type Surrounded = { walls: Wall[]; floorOpenings: Spot[][] };

const INSIDE_THE_WALL = -0.002;

export function doorFrame(wall: Wall, opening: Opening, { walls, floorOpenings }: Surrounded): FrameBar[] {
  const room = roomForCasing(wall, opening, walls);
  if (!room) {
    return [];
  }
  const standsOut = (side: Side): number =>
    hangsOverOpening(room, { wall, side, floorOpenings }) ? INSIDE_THE_WALL : CASING_STANDS_OUT;
  const [right, left] = [standsOut(1), standsOut(-1)];
  return casingAround(room, { bottom: 0, top: DOOR_TOP }, wall.thickness + right + left).map((bar) => ({
    ...bar,
    aside: (right - left) / 2,
  }));
}

function hangsOverOpening(
  { outer, inner }: CasingRoom,
  { wall, side, floorOpenings }: { wall: Wall; side: Side; floorOpenings: Spot[][] },
): boolean {
  return [outer.from, inner.from, inner.to, outer.to]
    .map((along) => spotOnFace({ wall, side }, along, CASING_STANDS_OUT / 2))
    .some((foot) => floorOpenings.some((corners) => isInside(foot, corners)));
}
