import type { Vector } from "./affine.ts";
import type { Surfaces } from "./glass.ts";
import { boundsOf } from "./shape.ts";
import type { Shape } from "./shape.ts";

type Part = { data: Buffer; target: number; accessor: Readonly<Record<string, unknown>> };

const FLOAT = 5126;
const UNSIGNED_SHORT = 5123;
const VERTICES = 34_962;
const TRIANGLES = 34_963;
const SPACE = 0x20;
const LISTS_PER_SURFACE = 4;
const SOLID = { pbrMetallicRoughness: { metallicFactor: 0, roughnessFactor: 0.9 } };
const GLASS = {
  name: "glass",
  alphaMode: "BLEND",
  pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 0.12], metallicFactor: 0, roughnessFactor: 0.1 },
};

export function writeShape({ solid, glass }: Surfaces): Buffer {
  const surfaces = [{ shape: solid, material: SOLID }, ...(glass ? [{ shape: glass, material: GLASS }] : [])].filter(
    ({ shape }) => shape.triangles.length > 0,
  );
  const parts = surfaces.flatMap(({ shape }) => partsOf(shape));
  const binary = Buffer.concat(parts.map(({ data }) => data));
  const description = {
    asset: { version: "2.0", generator: "Floorfable" },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0 }],
    meshes: [{ primitives: surfaces.map((_, surface) => describeSurface(surface)) }],
    materials: surfaces.map(({ material }) => material),
    accessors: parts.map(({ accessor }, index) => ({ bufferView: index, ...accessor })),
    bufferViews: parts.map(({ data, target }, index) => ({
      buffer: 0,
      byteOffset: parts.slice(0, index).reduce((sum, before) => sum + before.data.length, 0),
      byteLength: data.length,
      target,
    })),
    buffers: [{ byteLength: binary.length }],
  };
  const chunks = [chunk("JSON", padTo4(Buffer.from(JSON.stringify(description)), SPACE)), chunk("BIN\0", binary)];
  const header = Buffer.alloc(12);
  header.write("glTF", 0, "latin1");
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(
    chunks.reduce((sum, { length }) => sum + length, header.length),
    8,
  );
  return Buffer.concat([header, ...chunks]);
}

function describeSurface(surface: number): object {
  const first = surface * LISTS_PER_SURFACE;
  return {
    attributes: { POSITION: first, NORMAL: first + 1, TEXCOORD_0: first + 2 },
    indices: first + 3,
    material: surface,
  };
}

function partsOf(shape: Shape): Part[] {
  const { corners, triangles } = shape;
  const { min, max } = boundsOf(shape);
  const points = floats(
    "VEC3",
    corners.map(({ point }) => toRow(point)),
  );
  const limits = {
    min: toRow(min).map((value) => Math.fround(value)),
    max: toRow(max).map((value) => Math.fround(value)),
  };
  return [
    { ...points, accessor: { ...points.accessor, ...limits } },
    floats(
      "VEC3",
      corners.map(({ normal }) => toRow(normal)),
    ),
    floats(
      "VEC2",
      corners.map(({ onTexture }) => onTexture),
    ),
    {
      data: padTo4(Buffer.from(new Uint16Array(triangles.flat()).buffer), 0),
      target: TRIANGLES,
      accessor: { componentType: UNSIGNED_SHORT, count: triangles.length * 3, type: "SCALAR" },
    },
  ];
}

function floats(type: string, rows: readonly (readonly number[])[]): Part {
  return {
    data: Buffer.from(new Float32Array(rows.flat()).buffer),
    target: VERTICES,
    accessor: { componentType: FLOAT, count: rows.length, type },
  };
}

function toRow({ x, y, z }: Vector): number[] {
  return [x, y, z];
}

function chunk(kind: string, data: Buffer): Buffer {
  const header = Buffer.alloc(8);
  header.writeUInt32LE(data.length, 0);
  header.write(kind, 4, "latin1");
  return Buffer.concat([header, data]);
}

function padTo4(data: Buffer, filler: number): Buffer {
  return Buffer.concat([data, Buffer.alloc((4 - (data.length % 4)) % 4, filler)]);
}
