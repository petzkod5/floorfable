import { Matrix4, Vector3 } from "three";
import type { PerspectiveCamera } from "three";

import { extentOf, widen } from "../../lib/house/extent.ts";
import type { House } from "../../lib/house/house.ts";
import type { Level } from "../../lib/house/level.ts";
import { OVERHANG } from "../../lib/house/roof-shapes.ts";
import type { Bounds } from "../../lib/plan/geometry.ts";
import { WALL_HEIGHT } from "../../lib/plan/walls.ts";

type Direction = readonly [x: number, y: number, z: number];
type Frame = { width: number; height: number };
export type Outlook = { bounds: Bounds; height: number; seenFrom: Direction };
export type Viewpoint = { position: Vector3; target: Vector3 };

const FROM_ABOVE: Direction = [0.12, 0.9, 0.42];
const FROM_THE_FRONT: Direction = [0.5, 0.42, 0.76];
const LOOK_AT_SHARE = 0.4;
const CONTROLS_BESIDE = 60;
const CONTROLS_BELOW = 76;
const LEAST_SHARE = 0.5;
const UP = new Vector3(0, 1, 0);

export function outlookOn(house: House, shown: Level | null): Outlook {
  if (shown) {
    return { bounds: extentOf([shown.plan]), height: WALL_HEIGHT, seenFrom: FROM_ABOVE };
  }
  const walls = extentOf(house.levels.map(({ placed }) => placed));
  return { bounds: widen(walls, OVERHANG), height: house.height, seenFrom: FROM_THE_FRONT };
}

export function viewpointOn({ bounds, height, seenFrom }: Outlook, camera: PerspectiveCamera, frame: Frame): Viewpoint {
  const { left, right, top, bottom } = bounds;
  const target = new Vector3((left + right) / 2, height * LOOK_AT_SHARE, (top + bottom) / 2);
  const away = new Vector3(...seenFrom).normalize();
  const intoView = new Matrix4().lookAt(away, new Vector3(), UP).transpose();
  const reachUp = Math.tan((camera.fov * Math.PI) / 360);
  const reachAside = (reachUp * frame.width) / frame.height;
  const corners = [left, right].flatMap((x) =>
    [0, height].flatMap((y) => [top, bottom].map((z) => new Vector3(x, y, z).sub(target).applyMatrix4(intoView))),
  );
  const distances = corners.map(({ x, y, z }) => {
    const aside = Math.abs(x) / (reachAside * shareBetween(CONTROLS_BESIDE, frame.width));
    const upwards = Math.abs(y) / (reachUp * shareBetween(CONTROLS_BELOW, frame.height));
    return z + Math.max(aside, upwards);
  });
  return { position: away.multiplyScalar(Math.max(...distances)).add(target), target };
}

export function takeViewpoint(camera: PerspectiveCamera, { position, target }: Viewpoint): void {
  camera.position.copy(position);
  camera.lookAt(target);
}

function shareBetween(controls: number, length: number): number {
  return Math.max(1 - (2 * controls) / length, LEAST_SHARE);
}
