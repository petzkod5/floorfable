import { itemAt } from "../../item-at.ts";
import { BrokenModelError } from "../broken-model-error.ts";
import { openGlb, sliceView } from "./glb.ts";
import type { Accessor, Glb } from "./glb.ts";
import type { Mesh, TexturePoint, Triangle, Vertex } from "./mesh.ts";
import type { Vector } from "./vector.ts";

type Layout = { type: string; components: readonly number[]; maxCount: number };
type Column = { data: Buffer; start: number; stride: number; count: number; componentType: number };

const FLOAT = 5126;
const UNSIGNED_SHORT = 5123;
const UNSIGNED_INT = 5125;
const MAX_VERTICES = 400_000;
const MAX_TRIANGLES = 400_000;
const MAX_COORDINATE = 1000;
const WIDTHS: ReadonlyMap<string, number> = new Map([
  ["SCALAR", 1],
  ["VEC2", 2],
  ["VEC3", 3],
]);

export function readMesh(file: Buffer): Mesh {
  const glb = openGlb(file);
  const { attributes, indices } = itemAt(itemAt(glb.scene.meshes, 0).primitives, 0);
  const points = readVectors(openColumn(glb, attributes.POSITION, floats("VEC3")));
  const normals = readVectors(openColumn(glb, attributes.NORMAL, floats("VEC3")));
  const places = readTexturePoints(openColumn(glb, attributes.TEXCOORD_0, floats("VEC2")));
  if (normals.length !== points.length || places.length !== points.length) {
    throw new BrokenModelError("The shape's points, normals and texture places don't match.");
  }
  const vertices = points.map((point, index): Vertex => ({
    point,
    normal: itemAt(normals, index),
    onTexture: itemAt(places, index),
  }));
  return { vertices, triangles: readTriangles(glb, indices, vertices.length) };
}

export function readBaseColour(file: Buffer): Buffer {
  const glb = openGlb(file);
  const view = findBaseColour(glb.scene);
  if (view === undefined) {
    throw new BrokenModelError("The shape came without a texture.");
  }
  return sliceView(glb, view);
}

function findBaseColour({ materials, textures, images }: Glb["scene"]): number | undefined {
  const texture = materials[0]?.pbrMetallicRoughness?.baseColorTexture?.index ?? Infinity;
  return images[textures[texture]?.source ?? Infinity]?.bufferView;
}

function floats(type: string): Layout {
  return { type, components: [FLOAT], maxCount: MAX_VERTICES };
}

function openColumn(glb: Glb, index: number, layout: Layout): Column {
  const accessor = glb.scene.accessors.at(index);
  if (!accessor || accessor.type !== layout.type || !layout.components.includes(accessor.componentType)) {
    throw new BrokenModelError("The shape stores its points in an unknown way.");
  }
  if (accessor.count > layout.maxCount) {
    throw new BrokenModelError(`The shape has over ${layout.maxCount} entries in one list.`);
  }
  const data = sliceView(glb, accessor.bufferView);
  const width = widthOf(accessor);
  const stride = glb.scene.bufferViews.at(accessor.bufferView)?.byteStride ?? width;
  if (accessor.byteOffset + stride * (accessor.count - 1) + width > data.length) {
    throw new BrokenModelError("The shape's lists are longer than its data.");
  }
  return { data, start: accessor.byteOffset, stride, count: accessor.count, componentType: accessor.componentType };
}

function widthOf({ type, componentType }: Accessor): number {
  return (WIDTHS.get(type) ?? 1) * (componentType === UNSIGNED_SHORT ? 2 : 4);
}

function readVectors({ data, start, stride, count }: Column): Vector[] {
  return Array.from({ length: count }, (_, row) => {
    const place = start + row * stride;
    return {
      x: readCoordinate(data, place),
      y: readCoordinate(data, place + 4),
      z: readCoordinate(data, place + 8),
    };
  });
}

function readTexturePoints({ data, start, stride, count }: Column): TexturePoint[] {
  return Array.from({ length: count }, (_, row) => {
    const place = start + row * stride;
    return { x: readCoordinate(data, place), y: readCoordinate(data, place + 4) };
  });
}

function readCoordinate(data: Buffer, place: number): number {
  const value = data.readFloatLE(place);
  if (!(Math.abs(value) <= MAX_COORDINATE)) {
    throw new BrokenModelError("The shape has points that aren't numbers or are far away.");
  }
  return value;
}

function readTriangles(glb: Glb, index: number, vertexCount: number): Triangle[] {
  const layout = { type: "SCALAR", components: [UNSIGNED_SHORT, UNSIGNED_INT], maxCount: MAX_TRIANGLES * 3 };
  const { data, start, stride, count, componentType } = openColumn(glb, index, layout);
  if (count % 3 !== 0) {
    throw new BrokenModelError("The shape has a triangle without three corners.");
  }
  const readCorner = (row: number): number => {
    const place = start + row * stride;
    const corner = componentType === UNSIGNED_SHORT ? data.readUInt16LE(place) : data.readUInt32LE(place);
    if (corner >= vertexCount) {
      throw new BrokenModelError("The shape has triangles between points that don't exist.");
    }
    return corner;
  };
  return Array.from({ length: count / 3 }, (_, row) => [
    readCorner(row * 3),
    readCorner(row * 3 + 1),
    readCorner(row * 3 + 2),
  ]);
}
