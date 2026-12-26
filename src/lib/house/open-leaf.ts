import { wallBox } from "../plan/box.ts";
import { boxOfBar, CASING_STANDS_OUT, INTO_OPENING, spanAcross } from "../plan/casings.ts";
import type { FrameBar, Span } from "../plan/casings.ts";
import type { Spot } from "../plan/geometry.ts";
import type { Wall } from "../plan/model.ts";
import type { Side } from "../plan/paint/stretches.ts";
import { away } from "../plan/path.ts";
import { DOOR_TOP, pointOnWall } from "../plan/walls.ts";
import type { Obstacles } from "./obstacles.ts";

export type Doorway = { wall: Wall; walls: Wall[]; clear: Span; inward: Side };
export type Leaf = { slab: FrameBar; panels: FrameBar[]; handle: FrameBar };
type Hinged = { end: Side; width: number };
type InWall = { along: number; aside: number };
type Pose = InWall & { turn: number };
type Part = InWall & { width: number; depth: number; bottom: number; top: number };
type Place = { pose: Pose; space: FrameBar; backedAt: InWall };
type FindPlace = (doorway: Doorway, hinged: Hinged) => Place | null;

export const LEAF_BOTTOM = 0.012;
const HEIGHTS = { bottom: LEAF_BOTTOM, top: DOOR_TOP - INTO_OPENING - 0.003 };
const THICKNESS = 0.045;
const OFF_THE_WALL = CASING_STANDS_OUT + 0.014;
const HANDLE = { width: 0.12, depth: 0.05, bottom: 0.99, top: 1.012 };
const HANDLE_FROM_EDGE = 0.1;
const PANEL_STANDS_OUT = 0.012;
const PANELS = [
  { bottom: 0.2, top: 0.86 },
  { bottom: 1.06, top: 1.9 },
];
const AROUND_PANELS = 0.24;
const HAIR = 0.004;
const SIDE_WALL_DEPTH = 0.3;
const INTO_WALL = 0.02;

export function hangLeaf(doorway: Doorway, width: number, ends: Side[], obstacles: Obstacles): Leaf | null {
  const isFree = ({ space, backedAt }: Place): boolean =>
    obstacles.leaveFree(boxOfBar(doorway.wall, space)) && obstacles.isInWall(spotAt(doorway.wall, backedAt));
  const waysToStand: FindPlace[] = [againstSideWall, flatOnWall];
  const nearestSideFirst = ends.toSorted((one, other) => gapToSideWall(doorway, one) - gapToSideWall(doorway, other));
  for (const findPlace of waysToStand) {
    for (const end of nearestSideFirst) {
      const place = findPlace(doorway, { end, width });
      if (place && isFree(place)) {
        return leafAt(place.pose, width, end === doorway.inward ? 1 : -1);
      }
    }
  }
  return null;
}

function flatOnWall({ wall, clear, inward }: Doorway, { end, width }: Hinged): Place {
  const hinge = end === 1 ? clear.to : clear.from;
  const along = hinge + (end * width) / 2;
  const face = wall.thickness / 2;
  const deep = OFF_THE_WALL + THICKNESS + HANDLE.depth;
  return {
    pose: { along, aside: inward * (face + OFF_THE_WALL + THICKNESS / 2), turn: end === 1 ? 0 : Math.PI },
    space: { ...reachOf(along, width), ...HEIGHTS, depth: deep - HAIR, aside: inward * (face + (deep + HAIR) / 2) },
    backedAt: { along: hinge + end * (width - INTO_WALL), aside: 0 },
  };
}

function againstSideWall(doorway: Doorway, { end, width }: Hinged): Place | null {
  const { wall, clear, inward } = doorway;
  const hinge = end === 1 ? clear.to : clear.from;
  const gap = gapToSideWall(doorway, end);
  if (gap > width) {
    return null;
  }
  const room = gap - HAIR;
  const angle = Math.max(0, Math.asin(room / Math.hypot(width, THICKNESS)) - Math.atan(THICKNESS / width));
  const [lean, upright] = [Math.sin(angle), Math.cos(angle)];
  const start = {
    along: hinge + end * Math.min(room - THICKNESS, 0),
    aside: wall.thickness / 2 + OFF_THE_WALL + lean * THICKNESS,
  };
  const outerFace = { along: start.along + end * upright * THICKNESS, aside: start.aside - lean * THICKNESS };
  const tip = { along: outerFace.along + end * lean * width, aside: outerFace.aside + upright * width };
  const near = wall.thickness / 2 + HAIR;
  const deep = start.aside + upright * width - near;
  return {
    pose: {
      along: (start.along + tip.along) / 2,
      aside: (inward * (start.aside + tip.aside)) / 2,
      turn: Math.atan2(-inward * upright, end * lean),
    },
    space: {
      ...between(start.along - end * HANDLE.depth, hinge + end * (gap - HAIR)),
      ...HEIGHTS,
      depth: deep,
      aside: inward * (near + deep / 2),
    },
    backedAt: { along: tip.along + end * (INTO_WALL + HAIR), aside: inward * tip.aside },
  };
}

function gapToSideWall({ wall, walls, clear, inward }: Doorway, end: Side): number {
  const face = wall.thickness / 2;
  const band = between(inward * (face + HAIR), inward * (face + SIDE_WALL_DEPTH));
  const gaps = walls
    .filter((other) => other !== wall)
    .flatMap((other) => spanAcross(other, wall, band))
    .map(({ from, to }) => (end === 1 ? from - clear.to : clear.from - to));
  return Math.min(...gaps.filter((gap) => gap > 0));
}

function leafAt(pose: Pose, width: number, facing: Side): Leaf {
  const onFace = (THICKNESS + PANEL_STANDS_OUT) / 2;
  const panels = PANELS.flatMap((heights) =>
    [onFace, -onFace].map((aside) => ({
      ...heights,
      along: 0,
      aside,
      width: width - AROUND_PANELS,
      depth: PANEL_STANDS_OUT,
    })),
  );
  const handle = {
    ...HANDLE,
    along: width / 2 - HANDLE_FROM_EDGE,
    aside: (facing * (THICKNESS + HANDLE.depth)) / 2,
  };
  return {
    slab: partOn(pose, { along: 0, aside: 0, width, depth: THICKNESS, ...HEIGHTS }),
    panels: panels.map((panel) => partOn(pose, panel)),
    handle: partOn(pose, handle),
  };
}

function partOn({ along, aside, turn }: Pose, part: Part): FrameBar {
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  const middle = along + part.along * cos + part.aside * sin;
  const { width, depth, bottom, top } = part;
  return { ...reachOf(middle, width), bottom, top, depth, aside: aside + part.aside * cos - part.along * sin, turn };
}

function between(one: number, other: number): Span {
  return { from: Math.min(one, other), to: Math.max(one, other) };
}

function reachOf(middle: number, width: number): Span {
  return { from: middle - width / 2, to: middle + width / 2 };
}

function spotAt(wall: Wall, { along, aside }: InWall): Spot {
  const way = wallBox(wall).along;
  return away(pointOnWall(wall, along), { x: -way.z, z: way.x }, aside);
}
