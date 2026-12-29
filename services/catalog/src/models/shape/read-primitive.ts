import { MAX_TRIANGLES } from "../../model-contract.ts";
import { partAt } from "./glb.ts";
import type { Accessor, Glb, Primitive } from "./glb.ts";
import { RefusedModelError } from "./refused-model-error.ts";
import { MAX_CORNERS } from "./shape.ts";
import type { Corner, Shape, Triangle } from "./shape.ts";

type Layout = { type: string; width: number };
type ReadValue = (row: number, column: number) => number;
type Reader = { bytes: number; read: (data: Buffer, place: number) => number };

const FLOAT = 5126;
const READERS: ReadonlyMap<number, Reader> = new Map([
  [5121, { bytes: 1, read: (data, place) => data.readUInt8(place) }],
  [5123, { bytes: 2, read: (data, place) => data.readUInt16LE(place) }],
  [5125, { bytes: 4, read: (data, place) => data.readUInt32LE(place) }],
  [FLOAT, { bytes: 4, read: (data, place) => data.readFloatLE(place) }],
]);

export function countPrimitive({ description }: Glb, { attributes, indices }: Primitive): Record<keyof Shape, number> {
  return {
    corners: partAt(description.accessors, attributes.POSITION).count,
    triangles: partAt(description.accessors, indices).count / 3,
  };
}

export function readPrimitive(glb: Glb, primitive: Primitive): Shape {
  const counts = countPrimitive(glb, primitive);
  if (counts.corners > MAX_CORNERS || counts.triangles > MAX_TRIANGLES || !Number.isInteger(counts.triangles)) {
    throw new RefusedModelError("The shape has too many points, or a triangle without three corners.");
  }
  return { corners: readCorners(glb, primitive, counts.corners), triangles: readTriangles(glb, primitive, counts) };
}

function readCorners(glb: Glb, { attributes }: Primitive, count: number): Corner[] {
  const point = openFloats(glb, attributes.POSITION, count, { type: "VEC3", width: 3 });
  const normal = openFloats(glb, attributes.NORMAL, count, { type: "VEC3", width: 3 });
  const onTexture = openFloats(glb, attributes.TEXCOORD_0, count, { type: "VEC2", width: 2 });
  return Array.from({ length: count }, (_, row) => ({
    point: { x: point(row, 0), y: point(row, 1), z: point(row, 2) },
    normal: { x: normal(row, 0), y: normal(row, 1), z: normal(row, 2) },
    onTexture: [onTexture(row, 0), onTexture(row, 1)],
  }));
}

function readTriangles(glb: Glb, { indices }: Primitive, counts: Record<keyof Shape, number>): Triangle[] {
  const accessor = partAt(glb.description.accessors, indices);
  if (accessor.componentType === FLOAT) {
    throw new RefusedModelError("The shape's triangles aren't stored as whole numbers.");
  }
  const read = openAccessor(glb, accessor, { type: "SCALAR", width: 1 });
  const cornerAt = (row: number): number => {
    const corner = read(row, 0);
    if (corner >= counts.corners) {
      throw new RefusedModelError("The shape has triangles between points that don't exist.");
    }
    return corner;
  };
  return Array.from({ length: counts.triangles }, (_, row) => [
    cornerAt(row * 3),
    cornerAt(row * 3 + 1),
    cornerAt(row * 3 + 2),
  ]);
}

function openFloats(glb: Glb, index: number, count: number, layout: Layout): ReadValue {
  const accessor = partAt(glb.description.accessors, index);
  if (accessor.componentType !== FLOAT || accessor.count !== count) {
    throw new RefusedModelError("The shape's points, normals and places on the texture don't match.");
  }
  const read = openAccessor(glb, accessor, layout);
  return (row, column) => {
    const value = read(row, column);
    if (!Number.isFinite(value)) {
      throw new RefusedModelError("The shape has points that aren't numbers.");
    }
    return value;
  };
}

function openAccessor({ description, binary }: Glb, accessor: Accessor, { type, width }: Layout): ReadValue {
  const { byteOffset, byteLength, byteStride } = partAt(description.bufferViews, accessor.bufferView);
  const reader = READERS.get(accessor.componentType);
  if (!reader || accessor.type !== type) {
    throw new RefusedModelError("The shape stores its points in an unknown way.");
  }
  const rowBytes = width * reader.bytes;
  const stride = byteStride ?? rowBytes;
  const end = accessor.byteOffset + stride * (accessor.count - 1) + rowBytes;
  if (accessor.count === 0 || stride < rowBytes || end > byteLength || byteOffset + byteLength > binary.length) {
    throw new RefusedModelError("The shape's lists are longer than its data.");
  }
  const start = byteOffset + accessor.byteOffset;
  return (row, column) => reader.read(binary, start + row * stride + column * reader.bytes);
}
