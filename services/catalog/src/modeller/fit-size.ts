import { BrokenModelError } from "./broken-model-error.ts";
import type { Pose } from "./generator.ts";
import { boundsOf, changeMesh } from "./mesh/mesh.ts";
import type { Mesh } from "./mesh/mesh.ts";
import { divide, multiply, turnBy } from "./mesh/vector.ts";
import type { Vector } from "./mesh/vector.ts";
import { itemWithMost } from "./tally.ts";

type Facing = { cameraAzimuth: number; pose: Pose };

export const MAX_STRETCH = 1.15;

const FLAT = 0.0005;
const COMFORTABLE_ANGLE = 30;
const ANGLE_WEIGHT = 1 / 90;
const TIE_BREAKER = 0.00001;
const DOUBT_WEIGHT = 1 / 450;

export function stretchBetween(from: Vector, to: Vector): number {
  const { x, y, z } = divide(to, from);
  return Math.max(x, y, z) / Math.min(x, y, z);
}

export function assertSolid(mesh: Mesh): void {
  const { size } = boundsOf(mesh);
  const longest = Math.max(size.x, size.y, size.z);
  if (longest === 0 || Math.min(size.x, size.y, size.z) / longest < FLAT) {
    throw new BrokenModelError("The shape is flat.");
  }
}

export function findFront(mesh: Mesh, size: Vector, { cameraAzimuth, pose }: Facing): number {
  const made = boundsOf(mesh).size;
  return itemWithMost([0, -90, 90, 180], (turn) => {
    const turned = turn % 180 === 0 ? made : { x: made.z, y: made.y, z: made.x };
    const away = Math.max(0, Math.abs(wrap(cameraAzimuth + turn)) - COMFORTABLE_ANGLE) * ANGLE_WEIGHT;
    const doubt = pose === "facing-front" ? Math.abs(turn) * DOUBT_WEIGHT : 0;
    return -Math.log(stretchBetween(turned, size)) - away - doubt - Math.abs(turn) * TIE_BREAKER;
  });
}

export function turnMesh(mesh: Mesh, angle: number): Mesh {
  return angle === 0 ? mesh : changeMesh(mesh, turnBy(angle));
}

export function fitToSize(mesh: Mesh, size: Vector): Mesh {
  const { min, max, size: made } = boundsOf(mesh);
  const factor = divide(size, made);
  const base = { x: (min.x + max.x) / 2, y: min.y, z: (min.z + max.z) / 2 };
  return changeMesh(
    mesh,
    ({ x, y, z }) => multiply({ x: x - base.x, y: y - base.y, z: z - base.z }, factor),
    (normal) => divide(normal, factor),
  );
}

export function liesOnItsSide(made: Vector, size: Vector): boolean {
  const { x, y, z } = made;
  const lying = [
    { x: y, y: x, z },
    { x, y: z, z: y },
  ];
  return stretchBetween(made, size) > MAX_STRETCH && lying.some((other) => stretchBetween(other, size) < MAX_STRETCH);
}

function wrap(angle: number): number {
  return ((((angle + 180) % 360) + 360) % 360) - 180;
}
