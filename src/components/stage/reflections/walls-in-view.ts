import { Matrix4, Vector3 } from "three";
import type { Camera, Plane, Box2 } from "three";

import type { Point } from "../../../lib/plan/path.ts";
import { shareInSight } from "../../../lib/plan/sight.ts";
import type { Block } from "../../../lib/plan/wall-gaps.ts";
import { WALL_HEIGHT } from "../../../lib/plan/walls.ts";
import { findOnScreen } from "./on-screen.ts";
import { faceToward } from "./panes.ts";
import type { Pane, PaneFace } from "./panes.ts";

export type WallInView = { plane: Plane; panes: Pane[]; bounds: Box2; size: number; distance: number };
export type Storey = { blocks: Block[]; height: number };

export const FARTHEST = 8;
const SAME_DIRECTION = 0.9999;
const SAME_PLACE = 0.005;
const LOOKED_AT = [0.1, 0.5, 0.9];

export function findWallsInView(panes: Pane[], camera: Camera, storey: Storey): WallInView[] {
  const eye = new Vector3().setFromMatrixPosition(camera.matrixWorld);
  const toClip = new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  const walls: WallInView[] = [];
  for (const pane of panes) {
    const face = faceToward(eye, pane);
    const seen = face && lookAt(face, { eye, toClip, storey });
    const shared = seen && walls.find((wall) => isSamePlane(wall.plane, seen.plane));
    if (shared) {
      shared.panes.push(pane);
      shared.bounds.union(seen.bounds);
      shared.size += seen.size;
      shared.distance = Math.min(shared.distance, seen.distance);
    } else if (seen) {
      walls.push(seen);
    }
  }
  return walls;
}

export function isSamePlane(first: Plane, second: Plane): boolean {
  return first.normal.dot(second.normal) > SAME_DIRECTION && Math.abs(first.constant - second.constant) < SAME_PLACE;
}

function lookAt(
  { pane, plane, corners, middle }: PaneFace,
  { eye, toClip, storey }: { eye: Vector3; toClip: Matrix4; storey: Storey },
): WallInView | null {
  const distance = eye.distanceTo(middle);
  const { share, bounds } = findOnScreen(corners, toClip);
  if (distance > FARTHEST || share === 0) {
    return null;
  }
  const onStorey = ({ x, y, z }: Vector3): Point => ({ x, y: y - storey.height, z });
  const { y: height } = onStorey(middle);
  const isOnStorey = height > 0 && height < WALL_HEIGHT;
  const spots = spotsOn(corners).map((spot) => onStorey(spot));
  const size = isOnStorey ? share * shareInSight(onStorey(eye), spots, storey.blocks) : 0;
  return { plane, panes: [pane], bounds, size, distance };
}

function spotsOn([start, side, , up]: Vector3[]): Vector3[] {
  if (!start || !side || !up) {
    return [];
  }
  return LOOKED_AT.flatMap((across) =>
    LOOKED_AT.map((high) =>
      start.clone().addScaledVector(side.clone().sub(start), across).addScaledVector(up.clone().sub(start), high),
    ),
  );
}
