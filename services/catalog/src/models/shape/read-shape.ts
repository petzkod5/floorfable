import { MAX_TRIANGLES } from "../../model-contract.ts";
import { combine, isSlanted, UNCHANGED } from "./affine.ts";
import type { Affine } from "./affine.ts";
import { openGlb, partAt } from "./glb.ts";
import type { Glb, Node, Primitive } from "./glb.ts";
import { countPrimitive, readPrimitive } from "./read-primitive.ts";
import { RefusedModelError } from "./refused-model-error.ts";
import { MAX_CORNERS, moveShape } from "./shape.ts";
import type { Shape, Triangle } from "./shape.ts";

type Placed = { primitive: Primitive; affine: Affine };

export function readShape(file: Buffer): Shape {
  const glb = openGlb(file);
  const placed = placePrimitives(glb);
  assertSmall(glb, placed);
  const shapes = placed.map(({ primitive, affine }) => moveShape(readPrimitive(glb, primitive), affine));
  return joinShapes(shapes);
}

function placePrimitives({ description }: Glb): Placed[] {
  const { nodes, meshes, scenes, scene } = description;
  const waiting = partAt(scenes, scene).nodes.map((index) => ({ index, parent: UNCHANGED }));
  const seen = new Set<number>();
  const placed: Placed[] = [];
  for (const { index, parent } of waiting) {
    if (seen.has(index)) {
      throw new RefusedModelError("The shape's parts contain each other.");
    }
    seen.add(index);
    const node = partAt(nodes, index);
    const affine = combine(parent, affineOf(node));
    waiting.push(...node.children.map((child) => ({ index: child, parent: affine })));
    const primitives = node.mesh === undefined ? [] : partAt(meshes, node.mesh).primitives;
    placed.push(...primitives.map((primitive) => ({ primitive, affine })));
  }
  return placed;
}

function assertSmall(glb: Glb, placed: readonly Placed[]): void {
  const total = { corners: 0, triangles: 0 };
  for (const { primitive } of placed) {
    const { corners, triangles } = countPrimitive(glb, primitive);
    total.corners += corners;
    total.triangles += triangles;
  }
  if (total.triangles === 0) {
    throw new RefusedModelError("The shape is empty.");
  }
  if (total.triangles > MAX_TRIANGLES || total.corners > MAX_CORNERS) {
    throw new RefusedModelError(
      `The shape has ${total.triangles} triangles and ${total.corners} points. At most ${MAX_TRIANGLES} and ${MAX_CORNERS} are allowed.`,
    );
  }
}

function joinShapes(shapes: readonly Shape[]): Shape {
  const triangles: Triangle[] = [];
  let start = 0;
  for (const shape of shapes) {
    for (const [first, second, third] of shape.triangles) {
      triangles.push([start + first, start + second, start + third]);
    }
    start += shape.corners.length;
  }
  return { corners: shapes.flatMap(({ corners }) => corners), triangles };
}

function affineOf({ matrix, translation, rotation, scale }: Node): Affine {
  if (matrix) {
    const [xx, xy, xz, , yx, yy, yz, , zx, zy, zz, , ox, oy, oz] = matrix;
    const affine = {
      x: { x: xx, y: xy, z: xz },
      y: { x: yx, y: yy, z: yz },
      z: { x: zx, y: zy, z: zz },
      origin: { x: ox, y: oy, z: oz },
    };
    if (isSlanted(affine)) {
      throw new RefusedModelError("One of the shape's parts is slanted or flattened, which glTF doesn't allow.");
    }
    return affine;
  }
  const [x, y, z, turn] = rotation;
  const [wide, high, deep] = scale;
  return {
    x: { x: (1 - 2 * (y * y + z * z)) * wide, y: 2 * (x * y + z * turn) * wide, z: 2 * (x * z - y * turn) * wide },
    y: { x: 2 * (x * y - z * turn) * high, y: (1 - 2 * (x * x + z * z)) * high, z: 2 * (y * z + x * turn) * high },
    z: { x: 2 * (x * z + y * turn) * deep, y: 2 * (y * z - x * turn) * deep, z: (1 - 2 * (x * x + y * y)) * deep },
    origin: { x: translation[0], y: translation[1], z: translation[2] },
  };
}
