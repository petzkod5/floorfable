import { itemAt } from "../item-at.ts";
import type { Box } from "../plan/box.ts";
import { inFrame } from "../plan/geometry.ts";
import type { Wall } from "../plan/model.ts";
import { away } from "../plan/path.ts";
import { aroundWalls, lapOver, PROUD, reachAlong } from "./around-walls.ts";
import type { Divider, DividerSide, Slope, Storeys } from "./around-walls.ts";
import { sidesOf, wallsBeside } from "./beside-lane.ts";
import { blockFaces } from "./faces.ts";
import type { Face } from "./faces.ts";
import { INTO_WALL } from "./fit-stairs.ts";
import { LANDING_THICKNESS } from "./flight-faces.ts";
import { FLOOR_THICKNESS } from "./level.ts";
import { isHalfLanding } from "./ramps.ts";
import type { Ramp } from "./ramps.ts";

type Lanes = { lower: Ramp; upper: Ramp; height: number };

const GUARD = 0.95;
const NARROWEST = 0.02;
const NO_HEIGHT = 1e-6;
const LONGEST_POST = 0.8;

export function dividersOf(ramps: Ramp[], storeys: Storeys): Divider[] {
  const between = lanesOf(ramps).flatMap((lanes) => {
    const box = boxBetween(lanes);
    return box.depth < NARROWEST ? [] : aroundWalls(box, slopeBetween(lanes), storeys);
  });
  return [
    ...between,
    ...besideFirstSteps(itemAt(ramps, 0), storeys.below),
    ...besideLastSteps(itemAt(ramps, -1), storeys),
  ];
}

export function dividerFaces(dividers: Divider[]): Face[] {
  return dividers.flatMap(({ box, atStart, atEnd, hidden = [] }) =>
    blockFaces(box, { bottom: 0, top: 1 })
      .filter((face) => !hidden.some((side) => isOnSide(face, box, side)))
      .map((face) =>
        face.map((point) => {
          const { bottom, top } = inFrame(point, box.at, box.along).x < 0 ? atStart : atEnd;
          return { ...point, y: point.y === 0 ? bottom : top };
        }),
      )
      .filter((face) => !isFlat(face)),
  );
}

function isOnSide(face: Face, { at, along }: Box, side: DividerSide): boolean {
  if (side === "top" || side === "bottom") {
    return face.every(({ y }) => y === (side === "top" ? 1 : 0));
  }
  const spots = face.map((point) => inFrame(point, at, along));
  return side === "beside"
    ? new Set(spots.map(({ z }) => z < 0)).size === 1
    : spots.every(({ x }) => x < 0 === (side === "start"));
}

function isFlat(face: Face): boolean {
  const heights = face.map(({ y }) => y);
  const feet = new Set(face.map(({ x, z }) => `${x} ${z}`));
  return Math.max(...heights) - Math.min(...heights) < NO_HEIGHT && feet.size < face.length;
}

export function lanesOf(ramps: Ramp[]): Lanes[] {
  return ramps.flatMap(({ high }, index) =>
    isHalfLanding(ramps, index)
      ? [{ lower: itemAt(ramps, index - 1), upper: itemAt(ramps, index + 1), height: high }]
      : [],
  );
}

export function boxBetween({ lower, upper }: Lanes): Box {
  const { along } = upper.box;
  const { z: aside } = inFrame(lower.box.at, upper.box.at, along);
  const depth = Math.abs(aside) - (lower.box.depth + upper.box.depth) / 2 + INTO_WALL * 2;
  const across = { x: -along.z * Math.sign(aside), z: along.x * Math.sign(aside) };
  const at = away(upper.box.at, across, (upper.box.depth + depth) / 2 - INTO_WALL);
  return { at, along, width: upper.box.width, depth };
}

function slopeBetween({ lower, upper, height }: Lanes): Slope {
  const down = ((lower.high - lower.low) * upper.box.width) / lower.box.width;
  return (share) => ({
    bottom: Math.max(height - LANDING_THICKNESS - down * share, lower.low),
    top: height + (upper.high - height) * share + GUARD,
  });
}

function besideFirstSteps({ box, low, high }: Ramp, walls: Wall[]): Divider[] {
  return sidesOf(box).flatMap((way) => {
    const [nearest] = wallsBeside({ box, way, most: NARROWEST }, walls)
      .map(({ wall }) => ({ wall, share: reachAlong(box, wall).from }))
      .toSorted((first, second) => first.share - second.share);
    const length = (nearest?.share ?? 0) * box.width;
    if (!nearest || length < NARROWEST || length > LONGEST_POST) {
      return [];
    }
    const { wall, share } = nearest;
    const steps = lapOver(box, { from: 0, to: share });
    const at = away(steps.at, way, (box.depth + wall.thickness) / 2 - INTO_WALL);
    const top = low + GUARD;
    return [
      {
        box: { ...steps, at, depth: wall.thickness + PROUD * 6 },
        atStart: { bottom: low, top },
        atEnd: { bottom: low, top: top + (high - low) * share },
        hidden: ["end"],
      },
    ];
  });
}

function besideLastSteps({ box, low, high }: Ramp, { top, below, above }: Storeys): Divider[] {
  return sidesOf(box).flatMap((way) => {
    const [farthest] = wallsBeside({ box, way, most: NARROWEST }, below)
      .map(({ wall }) => ({ wall, share: reachAlong(box, wall).to }))
      .toSorted((first, second) => second.share - first.share);
    const length = (1 - (farthest?.share ?? 1)) * box.width;
    if (!farthest || length < NARROWEST || length > LONGEST_POST) {
      return [];
    }
    const { wall, share } = farthest;
    const steps = lapOver(box, { from: share, to: 1 });
    const at = away(steps.at, way, (box.depth + wall.thickness) / 2 - INTO_WALL);
    const isUnderWall = wallsBeside({ box, way, most: NARROWEST }, above).some(({ wall: over }) => {
      const reach = reachAlong(box, over);
      return reach.from <= share && reach.to >= 1;
    });
    const [ceiling, underFloor] = [top - FLOOR_THICKNESS, isUnderWall ? top + INTO_WALL * 2 : top - INTO_WALL];
    const under = low + (high - low) * share - FLOOR_THICKNESS;
    return [
      {
        box: { ...steps, at, depth: wall.thickness + PROUD * 6 },
        atStart: { bottom: under, top: underFloor },
        atEnd: { bottom: ceiling, top: underFloor },
        hidden: isUnderWall ? ["start", "top"] : ["start"],
      },
    ];
  });
}
