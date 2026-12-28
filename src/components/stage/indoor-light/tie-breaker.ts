import type { Vector3 } from "three";
import type { MeshBVH } from "three-mesh-bvh";

import { itemAt } from "../../../lib/item-at.ts";
import { BoxTree, FAR_SIDE, LEAF, SIDES } from "./box-tree.ts";
import type { Hit } from "./quick-search.ts";

export class TieBreaker {
  private readonly tree: BoxTree;
  private readonly order: Map<number, number>;

  constructor(tree: MeshBVH, triangles: Uint32Array) {
    this.tree = new BoxTree(tree);
    this.order = new Map([...triangles.entries()].map(([place, triangle]) => [triangle, place]));
  }

  winner(hits: Hit[], toward: Vector3, node = 0): Hit {
    if (hits.length === 1 || this.tree.axes[node] === LEAF) {
      return this.nearest(hits);
    }
    const second = this.tree.seconds[node] ?? 0;
    const middle = this.tree.firsts[second] ?? 0;
    const left = hits.filter((hit) => this.orderOf(hit) < middle);
    const right = hits.filter((hit) => this.orderOf(hit) >= middle);
    if (left.length === 0) {
      return this.winner(right, toward, second);
    }
    const fromLeft = this.winner(left, toward, node + 1);
    return right.length === 0 ? fromLeft : this.better(node, toward, fromLeft, this.winner(right, toward, second));
  }

  private better(node: number, toward: Vector3, left: Hit, right: Hit): Hit {
    const axis = this.tree.axes[node] ?? 0;
    if (toward.getComponent(axis) >= 0) {
      const edge = this.edgeOf(this.tree.seconds[node] ?? 0, axis);
      return left.place.getComponent(axis) <= edge || left.distance <= right.distance ? left : right;
    }
    const edge = this.edgeOf(node + 1, axis + FAR_SIDE);
    return right.place.getComponent(axis) >= edge || right.distance <= left.distance ? right : left;
  }

  private nearest(hits: Hit[]): Hit {
    return itemAt(
      hits.toSorted((one, two) => one.distance - two.distance || this.orderOf(one) - this.orderOf(two)),
      0,
    );
  }

  private orderOf({ triangle }: Hit): number {
    return this.order.get(triangle) ?? 0;
  }

  private edgeOf(node: number, side: number): number {
    return this.tree.boxes[node * SIDES + side] ?? 0;
  }
}
