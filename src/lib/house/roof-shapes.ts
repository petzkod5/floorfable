import { itemAt } from "../item-at.ts";
import { boxAround, cornersOf, wallBox } from "../plan/box.ts";
import { boundsOf } from "../plan/geometry.ts";
import type { Bounds } from "../plan/geometry.ts";
import type { Wall } from "../plan/model.ts";
import type { Point } from "../plan/path.ts";
import { edgesOfFace } from "./faces.ts";
import type { Face } from "./faces.ts";

export type RoofFaces = { shingles: Face[]; trim: Face[]; walls: Face[] };
export type Axis = "x" | "z";
type RoofArea = { bounds: Bounds; eave: number; slope: number };
type Local = (along: number, across: number, y: number) => Point;
type Frame = { length: number; span: number; at: Local };

export const OVERHANG = 0.35;
const THICKNESS = 0.16;
const FLAT_THICKNESS = 0.25;
const LIFT = 0.05;
const NEARLY_FLUSH = 0.06;
const JUST_BEHIND = 0.005;

export function gableRoof(area: RoofArea, ridge: Axis): RoofFaces {
  const { length, span, at } = frameOf(area.bounds, ridge);
  const { eave, slope } = area;
  const end = length / 2 + OVERHANG;
  const side = span / 2 + OVERHANG;
  const top = eave + (span / 2) * slope + LIFT;
  const low = eave - OVERHANG * slope + LIFT;
  const slopes = [1, -1].map((way) => [
    at(-end * way, side * way, low),
    at(end * way, side * way, low),
    at(end * way, 0, top),
    at(-end * way, 0, top),
  ]);
  const gables = [1, -1].map((way) => [
    at((length / 2) * way, (span / 2) * way, eave),
    at((length / 2) * way, (-span / 2) * way, eave),
    at((length / 2) * way, 0, top - LIFT),
  ]);
  return { ...boards(slopes, THICKNESS), walls: gables };
}

export function hipRoof(area: RoofArea): RoofFaces {
  const { bounds, eave, slope } = area;
  const { length, span, at } = frameOf(bounds, longerAxis(bounds));
  const end = length / 2 + OVERHANG;
  const side = span / 2 + OVERHANG;
  const top = eave + (span / 2) * slope + LIFT;
  const low = eave - OVERHANG * slope + LIFT;
  const ridge = (length - span) / 2;
  const faces = [1, -1].flatMap((way) => [
    [
      at(-end * way, side * way, low),
      at(end * way, side * way, low),
      at(ridge * way, 0, top),
      at(-ridge * way, 0, top),
    ],
    [at(end * way, side * way, low), at(end * way, -side * way, low), at(ridge * way, 0, top)],
  ]);
  return { ...boards(faces, THICKNESS), walls: [] };
}

export function leanToRoof(area: RoofArea, away: { axis: Axis; way: number }): RoofFaces {
  const { eave, slope } = area;
  const { length, span, at } = frameOf(area.bounds, away.axis === "x" ? "z" : "x");
  const way = away.axis === "x" ? -away.way : away.way;
  const outer = (span / 2) * way;
  const top = eave + span * slope;
  const end = (length / 2 + OVERHANG / 2) * way;
  const slopeFace = [
    at(-end, outer + OVERHANG * way, eave - OVERHANG * slope + LIFT),
    at(end, outer + OVERHANG * way, eave - OVERHANG * slope + LIFT),
    at(end, -outer, top + LIFT),
    at(-end, -outer, top + LIFT),
  ];
  const walls = [1, -1].map((side) => {
    const corners = [
      at((length / 2) * side, outer, eave),
      at((length / 2) * side, -outer, eave),
      at((length / 2) * side, -outer, top),
    ];
    return side === way ? corners : corners.toReversed();
  });
  return { ...boards([slopeFace], THICKNESS), walls };
}

export function flatRoof({ bounds, eave }: RoofArea): RoofFaces {
  const { length, span, at } = frameOf(bounds, "x");
  const end = length / 2 + OVERHANG;
  const side = span / 2 + OVERHANG;
  const top = eave + FLAT_THICKNESS;
  const face = [at(-end, side, top), at(end, side, top), at(end, -side, top), at(-end, -side, top)];
  return { ...boards([face], FLAT_THICKNESS), walls: [] };
}

export function flushWithWalls(bounds: Bounds, walls: Wall[]): Bounds {
  const beside = walls
    .map((wall) => boundsOf(cornersOf(wallBox(wall))))
    .filter((wall) => wall.left < bounds.right && wall.right > bounds.left)
    .filter((wall) => wall.top < bounds.bottom && wall.bottom > bounds.top)
    .map((wall) => boundsOf(cornersOf(boxAround(wall, -JUST_BEHIND))));
  const flush = (side: keyof Bounds): number => {
    const gapTo = (wall: Bounds): number => Math.abs(wall[side] - bounds[side]);
    const [nearest] = beside.toSorted((first, second) => gapTo(first) - gapTo(second));
    return nearest && gapTo(nearest) < NEARLY_FLUSH ? nearest[side] : bounds[side];
  };
  return { left: flush("left"), right: flush("right"), top: flush("top"), bottom: flush("bottom") };
}

export function longerAxis({ left, right, top, bottom }: Bounds): Axis {
  return right - left >= bottom - top ? "x" : "z";
}

export function mergeRoofs(roofs: RoofFaces[]): RoofFaces {
  return {
    shingles: roofs.flatMap(({ shingles }) => shingles),
    trim: roofs.flatMap(({ trim }) => trim),
    walls: roofs.flatMap(({ walls }) => walls),
  };
}

function boards(faces: Face[], thickness: number): Pick<RoofFaces, "shingles" | "trim"> {
  return { shingles: faces, trim: faces.flatMap((face) => edgesOfFace(face, thickness)) };
}

function frameOf({ left, right, top, bottom }: Bounds, ridge: Axis): Frame {
  const middle = { x: (left + right) / 2, z: (top + bottom) / 2 };
  const sizes = [right - left, bottom - top];
  const isAcross = ridge === "x";
  return {
    length: itemAt(sizes, isAcross ? 0 : 1),
    span: itemAt(sizes, isAcross ? 1 : 0),
    at: (along, across, y) =>
      isAcross ? { x: middle.x + along, y, z: middle.z + across } : { x: middle.x - across, y, z: middle.z + along },
  };
}
