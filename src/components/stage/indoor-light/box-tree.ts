import type { Ray } from "three";
import type { MeshBVH } from "three-mesh-bvh";

import { itemAt } from "../../../lib/item-at.ts";

type Node = { box: Float32Array; axis: number; second: number; first: number; count: number };

export const LEAF = 3;
const SIDES = 6;
const FAR_SIDE = 3;
const AROUND_EACH_BOX = 1e-4;

export class BoxTree {
  readonly axes: Uint8Array;
  readonly seconds: Uint32Array;
  readonly firsts: Uint32Array;
  readonly counts: Uint32Array;
  private readonly boxes: Float32Array;
  private fromX = 0;
  private fromY = 0;
  private fromZ = 0;
  private inverseX = 0;
  private inverseY = 0;
  private inverseZ = 0;
  private sideX = 0;
  private sideY = 0;
  private sideZ = 0;

  constructor(tree: MeshBVH) {
    const nodes = nodesOf(tree);
    this.boxes = new Float32Array(nodes.length * SIDES);
    for (const [node, { box }] of nodes.entries()) {
      this.boxes.set(
        box.map((edge, side) => widened(edge, side)),
        node * SIDES,
      );
    }
    this.axes = Uint8Array.from(nodes, ({ axis }) => axis);
    this.seconds = Uint32Array.from(nodes, ({ second }) => second);
    this.firsts = Uint32Array.from(nodes, ({ first }) => first);
    this.counts = Uint32Array.from(nodes, ({ count }) => count);
  }

  aim({ origin, direction }: Ray): void {
    this.fromX = origin.x;
    this.fromY = origin.y;
    this.fromZ = origin.z;
    this.inverseX = 1 / direction.x;
    this.inverseY = 1 / direction.y;
    this.inverseZ = 1 / direction.z;
    this.sideX = this.inverseX < 0 ? FAR_SIDE : 0;
    this.sideY = this.inverseY < 0 ? FAR_SIDE : 0;
    this.sideZ = this.inverseZ < 0 ? FAR_SIDE : 0;
  }

  isCrossed(node: number, farthest: number): boolean {
    const { boxes, fromX, fromY, fromZ, inverseX, inverseY, inverseZ, sideX, sideY, sideZ } = this;
    const box = node * SIDES;
    const nearX = ((boxes[box + sideX] ?? 0) - fromX) * inverseX;
    const farX = ((boxes[box + FAR_SIDE - sideX] ?? 0) - fromX) * inverseX;
    const nearY = ((boxes[box + 1 + sideY] ?? 0) - fromY) * inverseY;
    const farY = ((boxes[box + 1 + FAR_SIDE - sideY] ?? 0) - fromY) * inverseY;
    const nearZ = ((boxes[box + 2 + sideZ] ?? 0) - fromZ) * inverseZ;
    const farZ = ((boxes[box + 2 + FAR_SIDE - sideZ] ?? 0) - fromZ) * inverseZ;
    const near = Math.max(nearX, nearY, nearZ, 0);
    const far = Math.min(farX, farY, farZ, farthest);
    return !(near > far);
  }
}

function widened(edge: number, side: number): number {
  return side < FAR_SIDE ? edge - AROUND_EACH_BOX : edge + AROUND_EACH_BOX;
}

function nodesOf(tree: MeshBVH): Node[] {
  const nodes: Node[] = [];
  const above: Node[] = [];
  let first = 0;
  tree.traverse((depth, isLeaf, box, ...[axisOrFirst, count]) => {
    const node = { box, axis: isLeaf ? LEAF : axisOrFirst, second: 0, first, count: isLeaf ? count : 0 };
    if (depth > 0) {
      itemAt(above, depth - 1).second = nodes.length;
    }
    above[depth] = node;
    nodes.push(node);
    first += node.count;
  });
  return nodes;
}
