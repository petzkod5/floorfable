import type { Vector } from "../../src/models/shape/affine.ts";
import type { Corner, Shape, Triangle } from "../../src/models/shape/shape.ts";
import { writeShape } from "../../src/models/shape/write-shape.ts";

type Side = { normal: Vector; right: Vector; up: Vector };

const SIDES: readonly Side[] = [
  { normal: { x: 1, y: 0, z: 0 }, right: { x: 0, y: 0, z: -1 }, up: { x: 0, y: 1, z: 0 } },
  { normal: { x: -1, y: 0, z: 0 }, right: { x: 0, y: 0, z: 1 }, up: { x: 0, y: 1, z: 0 } },
  { normal: { x: 0, y: 1, z: 0 }, right: { x: 1, y: 0, z: 0 }, up: { x: 0, y: 0, z: -1 } },
  { normal: { x: 0, y: -1, z: 0 }, right: { x: 1, y: 0, z: 0 }, up: { x: 0, y: 0, z: 1 } },
  { normal: { x: 0, y: 0, z: 1 }, right: { x: 1, y: 0, z: 0 }, up: { x: 0, y: 1, z: 0 } },
  { normal: { x: 0, y: 0, z: -1 }, right: { x: -1, y: 0, z: 0 }, up: { x: 0, y: 1, z: 0 } },
];
const PLACES = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
] as const;

export function makeBox(size: Vector, lift = 0): Buffer {
  return writeShape({ solid: boxShape(size, lift), glass: null });
}

export function withParts(file: Buffer, change: Readonly<Record<string, unknown>>): Buffer {
  const jsonEnd = 20 + file.readUInt32LE(12);
  const before: unknown = JSON.parse(file.toString("utf8", 20, jsonEnd));
  const text = JSON.stringify(Object.assign(new Map(), before, change));
  const json = Buffer.from(text.padEnd(Math.ceil(text.length / 4) * 4));
  const changed = Buffer.concat([file.subarray(0, 20), json, file.subarray(jsonEnd)]);
  changed.writeUInt32LE(json.length, 12);
  changed.writeUInt32LE(changed.length, 8);
  return changed;
}

function boxShape(size: Vector, lift: number): Shape {
  const corners = SIDES.flatMap((side) =>
    PLACES.map(([across, along]) => cornerOf(side, size, { across, along, lift })),
  );
  const triangles = SIDES.flatMap((_, side): Triangle[] => [
    [side * 4, side * 4 + 1, side * 4 + 2],
    [side * 4, side * 4 + 2, side * 4 + 3],
  ]);
  return { corners, triangles };
}

function cornerOf(
  { normal, right, up }: Side,
  size: Vector,
  { across, along, lift }: { across: number; along: number; lift: number },
): Corner {
  const at = (axis: keyof Vector): number => (normal[axis] + right[axis] * across + up[axis] * along) / 2;
  return {
    point: { x: at("x") * size.x, y: (at("y") + 0.5) * size.y + lift, z: at("z") * size.z },
    normal,
    onTexture: [(across + 1) / 2, (along + 1) / 2],
  };
}
