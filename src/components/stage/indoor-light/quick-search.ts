import { BufferAttribute, BufferGeometry, Ray, Vector3 } from "three";
import { MeshBVH, SAH } from "three-mesh-bvh";

import { BoxTree, LEAF } from "./box-tree.ts";
import type { Triple } from "./chart.ts";

export type Hit = { triangle: number; distance: number; place: Vector3 };

const TRIANGLES_IN_LEAF = 4;
const CLOSEST = 1e-4;
const SAME_PLACE = 1e-7;
const OFF_THE_TRIANGLE = 5e-5;

export class QuickSearch {
  private readonly ray = new Ray();
  private readonly tree: BoxTree;
  private readonly triangles: Uint32Array;
  private readonly corners: Float32Array;
  private readonly shape = [new Vector3(), new Vector3(), new Vector3()] as const;
  private readonly spot = new Vector3();
  private hits: Hit[] = [];
  private farthest = Infinity;
  private isAnyEnough = false;

  constructor(corners: Float32Array, triangles: number[]) {
    const tree = treeOver(corners, triangles);
    this.tree = new BoxTree(tree);
    this.triangles = trianglesIn(tree);
    this.corners = corners;
  }

  findNearest(from: Triple, toward: Triple): Hit[] {
    this.isAnyEnough = false;
    this.start(from, toward, Infinity);
    return this.hits.length > 1
      ? this.hits.filter(({ distance }) => distance <= this.farthest + SAME_PLACE)
      : this.hits;
  }

  isClear(from: Triple, toward: Triple, distance: number): boolean {
    this.isAnyEnough = true;
    this.start(from, toward, distance);
    return this.hits.length === 0;
  }

  private start(from: Triple, toward: Triple, distance: number): void {
    this.ray.origin.set(from[0], from[1], from[2]);
    this.ray.direction.set(toward[0], toward[1], toward[2]);
    this.tree.aim(this.ray);
    this.farthest = distance;
    this.hits = [];
    this.search(0);
  }

  private search(node: number): boolean {
    if (!this.tree.isCrossed(node, this.farthest)) {
      return false;
    }
    const axis = this.tree.axes[node] ?? LEAF;
    if (axis === LEAF) {
      return this.searchLeaf(node);
    }
    const second = this.tree.seconds[node] ?? 0;
    return this.ray.direction.getComponent(axis) >= 0
      ? this.search(node + 1) || this.search(second)
      : this.search(second) || this.search(node + 1);
  }

  private searchLeaf(node: number): boolean {
    const first = this.tree.firsts[node] ?? 0;
    const end = first + (this.tree.counts[node] ?? 0);
    for (let place = first; place < end; place++) {
      this.tryTriangle(this.triangles[place] ?? 0);
    }
    return this.isAnyEnough && this.hits.length > 0;
  }

  private tryTriangle(triangle: number): void {
    const { ray, shape, spot, corners } = this;
    shape[0].fromArray(corners, triangle * 9);
    shape[1].fromArray(corners, triangle * 9 + 3);
    shape[2].fromArray(corners, triangle * 9 + 6);
    if (!ray.intersectTriangle(shape[0], shape[1], shape[2], false, spot)) {
      return;
    }
    const distance = ray.origin.distanceTo(spot);
    const farthest = this.isAnyEnough ? this.farthest : this.farthest + SAME_PLACE;
    if (distance >= CLOSEST && distance <= farthest && this.isOnTriangle()) {
      this.hits.push({ triangle, distance, place: spot.clone() });
      this.farthest = this.isAnyEnough ? this.farthest : Math.min(this.farthest, distance);
    }
  }

  private isOnTriangle(): boolean {
    const [one, two, three] = this.shape;
    const { spot } = this;
    return (
      isBetween(spot.x, one.x, two.x, three.x) &&
      isBetween(spot.y, one.y, two.y, three.y) &&
      isBetween(spot.z, one.z, two.z, three.z)
    );
  }
}

function treeOver(corners: Float32Array, triangles: number[]): MeshBVH {
  const index = triangles.flatMap((triangle) => [triangle * 3, triangle * 3 + 1, triangle * 3 + 2]);
  const shape = new BufferGeometry().setAttribute("position", new BufferAttribute(corners, 3)).setIndex(index);
  return new MeshBVH(shape, { targetLeafSize: TRIANGLES_IN_LEAF, strategy: SAH });
}

function trianglesIn({ geometry }: MeshBVH): Uint32Array {
  const index = geometry.index?.array ?? [];
  return Uint32Array.from({ length: index.length / 3 }, (_, place) => (index[place * 3] ?? 0) / 3);
}

function isBetween(place: number, one: number, two: number, three: number): boolean {
  return place >= Math.min(one, two, three) - OFF_THE_TRIANGLE && place <= Math.max(one, two, three) + OFF_THE_TRIANGLE;
}
