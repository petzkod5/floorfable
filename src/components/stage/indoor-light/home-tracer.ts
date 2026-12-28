import { BufferAttribute, BufferGeometry, DoubleSide } from "three";
import type { Vector3 } from "three";
import { CENTER, MeshBVH, SAH } from "three-mesh-bvh";
import type { SplitStrategy } from "three-mesh-bvh";

import { itemAt } from "../../../lib/item-at.ts";
import { clamp } from "../../../lib/plan/geometry.ts";
import { dot, FIRST_SKY, SKY_AROUND, SKY_UPWARD, spotIn } from "./chart.ts";
import type { Chart, Surface, Triple } from "./chart.ts";
import { CLOSEST, QuickSearch } from "./quick-search.ts";
import type { Hit } from "./quick-search.ts";
import { TieBreaker } from "./tie-breaker.ts";

export type Shapes = {
  corners: Float32Array<ArrayBuffer>;
  surfaceOf: Uint16Array<ArrayBuffer>;
  surfaces: Surface[];
};
type Sight = { surface: number; place: Vector3; isInside: boolean };

const TRIANGLES_IN_LEAF = 4;

export class HomeTracer {
  private readonly surfaces: Surface[];
  private readonly surfaceOf: Uint16Array;
  private readonly tree: MeshBVH;
  private readonly triangles: Uint32Array;
  private readonly ties: TieBreaker;
  private readonly quick: QuickSearch;

  constructor({ corners, surfaceOf, surfaces }: Shapes) {
    const index = cornersInTheWay(surfaceOf, surfaces);
    this.tree = treeOf(corners, index, CENTER);
    this.triangles = trianglesIn(this.tree);
    this.ties = new TieBreaker(this.tree, this.triangles);
    const quickTree = treeOf(corners, index, SAH);
    this.quick = new QuickSearch(corners, trianglesIn(quickTree), quickTree);
    this.surfaceOf = surfaceOf;
    this.surfaces = surfaces;
  }

  look(from: Triple, toward: Triple): Sight | null {
    const hit = this.nearest(from, toward);
    if (!hit) {
      return null;
    }
    const surface = this.surfaceOf[hit.triangle] ?? 0;
    const { facing, isSolid } = itemAt(this.surfaces, surface);
    return { surface, place: hit.place, isInside: isSolid && dot(facing, toward) > 0 };
  }

  isClear(from: Triple, toward: Triple, distance = Infinity): boolean {
    const hits = this.quick.findAny(from, toward, distance);
    return hits.some((hit) => this.quick.isDoubtful(hit)) ? this.cast(distance) === null : hits.length === 0;
  }

  private nearest(from: Triple, toward: Triple): Pick<Hit, "triangle" | "place"> | null {
    const hits = this.quick.findNearest(from, toward);
    if (hits.some((hit) => this.quick.isDoubtful(hit))) {
      const hit = this.cast(Infinity);
      return hit && { triangle: this.triangles[hit.faceIndex ?? 0] ?? 0, place: hit.point };
    }
    return hits.length > 1 ? this.ties.winner(hits, this.quick.ray.direction) : (hits[0] ?? null);
  }

  private cast(distance: number): ReturnType<MeshBVH["raycastFirst"]> {
    return this.tree.raycastFirst(this.quick.ray, DoubleSide, CLOSEST, distance);
  }
}

function treeOf(corners: Float32Array, index: number[], strategy: SplitStrategy): MeshBVH {
  const shape = new BufferGeometry().setAttribute("position", new BufferAttribute(corners, 3)).setIndex(index);
  return new MeshBVH(shape, { targetLeafSize: TRIANGLES_IN_LEAF, strategy });
}

function trianglesIn({ geometry }: MeshBVH): Uint32Array {
  const index = geometry.index?.array ?? [];
  return Uint32Array.from({ length: index.length / 3 }, (_, place) => (index[place * 3] ?? 0) / 3);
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
