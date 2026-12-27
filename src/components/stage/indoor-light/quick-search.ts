import { Ray, Vector3 } from "three";
import type { MeshBVH } from "three-mesh-bvh";

import { BoxTree, LEAF, LEEWAY } from "./box-tree.ts";
import type { Triple } from "./chart.ts";

export type Hit = { triangle: number; distance: number; place: Vector3 };

export const CLOSEST = 1e-4;
const ALMOST_LEVEL = 1e-6;

export class QuickSearch {
  readonly ray = new Ray();
  private readonly tree: BoxTree;
  private readonly triangles: Uint32Array;
  private readonly corners: Float32Array;
  private readonly shape = [new Vector3(), new Vector3(), new Vector3()] as const;
  private readonly spot = new Vector3();
  private hits: Hit[] = [];
  private farthest = Infinity;
  private limit = Infinity;
  private isAnyEnough = false;

  constructor(corners: Float32Array, triangles: Uint32Array, tree: MeshBVH) {
    this.tree = new BoxTree(tree);
    this.triangles = triangles;
    this.corners = corners;
  }

  findNearest(from: Triple, toward: Triple): Hit[] {
    this.isAnyEnough = false;
    return this.start(from, toward, Infinity);
  }

  findAny(from: Triple, toward: Triple, distance: number): Hit[] {
    this.isAnyEnough = true;
    return this.start(from, toward, distance);
  }

  isDoubtful({ triangle, distance, place }: Hit): boolean {
    return (
      distance < CLOSEST + LEEWAY ||
      distance > this.limit - LEEWAY ||
      this.isOnEdge(triangle * 9, place.x, this.ray.direction.x) ||
      this.isOnEdge(triangle * 9 + 1, place.y, this.ray.direction.y) ||
      this.isOnEdge(triangle * 9 + 2, place.z, this.ray.direction.z)
    );
  }

  private start(from: Triple, toward: Triple, distance: number): Hit[] {
    this.ray.origin.set(from[0], from[1], from[2]);
    this.ray.direction.set(toward[0], toward[1], toward[2]);
    this.tree.aim(this.ray);
    this.limit = distance;
    this.farthest = distance;
    this.hits = [];
    this.search(0);
    return this.hits;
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
    const { ray, shape, spot, corners, limit } = this;
    shape[0].fromArray(corners, triangle * 9);
    shape[1].fromArray(corners, triangle * 9 + 3);
    shape[2].fromArray(corners, triangle * 9 + 6);
    if (!ray.intersectTriangle(shape[0], shape[1], shape[2], false, spot)) {
      return;
    }
    const distance = ray.origin.distanceTo(spot);
    if (distance >= CLOSEST && distance <= limit && distance <= this.farthest + LEEWAY) {
      if (distance < this.farthest - LEEWAY) {
        this.hits = [];
      }
      this.hits.push({ triangle, distance, place: spot.clone() });
      this.farthest = Math.min(this.farthest, distance);
    }
  }

  private isOnEdge(corner: number, place: number, along: number): boolean {
    const one = this.corners[corner] ?? 0;
    const two = this.corners[corner + 3] ?? 0;
    const three = this.corners[corner + 6] ?? 0;
    const low = Math.min(one, two, three);
    const high = Math.max(one, two, three);
    return high - low < LEEWAY
      ? Math.abs(place - low) > LEEWAY || Math.abs(along) < ALMOST_LEVEL
      : place - low < LEEWAY || high - place < LEEWAY;
  }
}
