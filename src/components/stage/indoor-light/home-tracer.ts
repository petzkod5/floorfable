import { BufferAttribute, BufferGeometry, DoubleSide, Ray, Vector3 } from "three";
import { MeshBVH } from "three-mesh-bvh";

import { itemAt } from "../../../lib/item-at.ts";
import { clamp } from "../../../lib/plan/geometry.ts";
import { dot, FIRST_SKY, SKY_AROUND, SKY_UPWARD, spotIn } from "./chart.ts";
import type { Chart, Surface, Triple } from "./chart.ts";

export type Shapes = {
  corners: Float32Array<ArrayBuffer>;
  surfaceOf: Uint16Array<ArrayBuffer>;
  surfaces: Surface[];
};
type Hit = { surface: number; place: Vector3; isInside: boolean };

const CLOSEST = 1e-4;

export class HomeTracer {
  private readonly surfaces: Surface[];
  private readonly surfaceOf: Uint16Array;
  private readonly triangles: ArrayLike<number>;
  private readonly tree: MeshBVH;
  private readonly ray = new Ray(new Vector3(), new Vector3());

  constructor({ corners, surfaceOf, surfaces }: Shapes) {
    const shape = new BufferGeometry().setAttribute("position", new BufferAttribute(corners, 3));
    shape.setIndex(cornersInTheWay(surfaceOf, surfaces));
    this.tree = new MeshBVH(shape, { targetLeafSize: 4 });
    this.triangles = shape.index?.array ?? [];
    this.surfaceOf = surfaceOf;
    this.surfaces = surfaces;
  }

  look(from: Triple, toward: Triple): Hit | null {
    const hit = this.cast(from, toward, Infinity);
    if (!hit) {
      return null;
    }
    const triangle = (this.triangles[(hit.faceIndex ?? 0) * 3] ?? 0) / 3;
    const surface = this.surfaceOf[triangle] ?? 0;
    const { facing, isSolid } = itemAt(this.surfaces, surface);
    return { surface, place: hit.point, isInside: isSolid && dot(facing, toward) > 0 };
  }

  isClear(from: Triple, toward: Triple, distance = Infinity): boolean {
    return this.cast(from, toward, distance) === null;
  }

  private cast(from: Triple, toward: Triple, distance: number): ReturnType<MeshBVH["raycastFirst"]> {
    this.ray.origin.set(...from);
    this.ray.direction.set(...toward);
    return this.tree.raycastFirst(this.ray, DoubleSide, CLOSEST, distance);
  }
}

function cornersInTheWay(surfaceOf: Uint16Array, surfaces: Surface[]): number[] {
  return [...surfaceOf.entries()]
    .filter(([, surface]) => itemAt(surfaces, surface).blocksLight)
    .flatMap(([triangle]) => [triangle * 3, triangle * 3 + 1, triangle * 3 + 2]);
}

export function skyPart([x, y, z]: Triple): number {
  const around = Math.floor((Math.atan2(z, x) / (2 * Math.PI) + 0.5) * SKY_AROUND) % SKY_AROUND;
  const upward = Math.min(2 * SKY_UPWARD - 1, Math.floor((y + 1) * SKY_UPWARD));
  return FIRST_SKY + upward * SKY_AROUND + around;
}

export function nearestSpot(chart: Chart, { x, y, z }: Vector3): number {
  const { start, across, up, columns, rows, stepAcross, stepUp } = chart;
  const from: Triple = [x - start[0], y - start[1], z - start[2]];
  const column = clamp(Math.round(dot(from, across) / stepAcross), 0, columns - 1);
  const row = clamp(Math.round(dot(from, up) / stepUp), 0, rows - 1);
  return spotIn(chart, column, row);
}
