import { itemAt } from "../item-at.ts";
import { cornersOf } from "../plan/box.ts";
import type { Box } from "../plan/box.ts";
import type { Segment, Spot } from "../plan/geometry.ts";
import type { Point } from "../plan/path.ts";
import { wound } from "./cut.ts";

export type Face = Point[];
export type Heights = { bottom: number; top: number };

export function facingUp(corners: Spot[], y: number): Face {
  return atHeight(wound(corners), y).toReversed();
}

export function facingDown(corners: Spot[], y: number): Face {
  return atHeight(wound(corners), y);
}

export function upright({ start, end }: Segment, { bottom, top }: Heights): Face {
  return [
    { ...start, y: bottom },
    { ...end, y: bottom },
    { ...end, y: top },
    { ...start, y: top },
  ];
}

export function blockFaces(box: Box, { bottom, top }: Heights): Face[] {
  const corners = wound(cornersOf(box));
  const sides = corners.map((start, index) =>
    upright({ start: itemAt(corners, (index + 1) % corners.length), end: start }, { bottom, top }),
  );
  return [facingUp(corners, top), facingDown(corners, bottom), ...sides];
}

export function edgesOfFace(face: Face, thickness: number): Face[] {
  const lower = (point: Point): Point => ({ ...point, y: point.y - thickness });
  const sides = face.map((start, index) => {
    const end = itemAt(face, (index + 1) % face.length);
    return [end, start, lower(start), lower(end)];
  });
  return [face.map((point) => lower(point)).toReversed(), ...sides];
}

function atHeight(corners: Spot[], y: number): Face {
  return corners.map(({ x, z }) => ({ x, y, z }));
}
