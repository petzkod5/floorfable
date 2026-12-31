import { sumOf } from "../tally.ts";
import { boundsOf } from "./mesh.ts";
import type { Mesh } from "./mesh.ts";

type Part = { data: Buffer; accessor: Readonly<Record<string, unknown>>; target: number };

const FLOAT = 5126;
const UNSIGNED_SHORT = 5123;
const UNSIGNED_INT = 5125;
const VERTICES = 34_962;
const TRIANGLES = 34_963;
const MAX_SHORT_INDEX = 65_534;

export function writeGlb(mesh: Mesh): Buffer {
  const parts = [...vertexParts(mesh), trianglePart(mesh)];
  const starts = parts.map((_, index) => sumOf(parts.slice(0, index), ({ data }) => data.length));
  const binary = Buffer.concat(parts.map(({ data }) => data));
  const scene = {
    asset: { version: "2.0", generator: "Floorfable" },
    buffers: [{ byteLength: binary.length }],
    bufferViews: parts.map(({ data, target }, index) => ({
      buffer: 0,
      byteOffset: starts[index],
      byteLength: data.length,
      target,
    })),
    accessors: parts.map(({ accessor }, index) => ({ bufferView: index, ...accessor })),
    materials: [{ pbrMetallicRoughness: { metallicFactor: 0, roughnessFactor: 0.85 }, doubleSided: true }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0, NORMAL: 1, TEXCOORD_0: 2 }, indices: 3, material: 0 }] }],
    nodes: [{ mesh: 0 }],
    scenes: [{ nodes: [0] }],
    scene: 0,
  };
  return joinChunks(Buffer.from(JSON.stringify(scene)), binary);
}

function vertexParts(mesh: Mesh): Part[] {
  const { vertices } = mesh;
  const points = floatPart(
    "VEC3",
    vertices.map(({ point: { x, y, z } }) => [x, y, z]),
  );
  const { min, max } = boundsOf(mesh);
  const limits = {
    min: [min.x, min.y, min.z].map((value) => Math.fround(value)),
    max: [max.x, max.y, max.z].map((value) => Math.fround(value)),
  };
  return [
    { ...points, accessor: { ...points.accessor, ...limits } },
    floatPart(
      "VEC3",
      vertices.map(({ normal: { x, y, z } }) => [x, y, z]),
    ),
    floatPart(
      "VEC2",
      vertices.map(({ onTexture: { x, y } }) => [x, y]),
    ),
  ];
}

function floatPart(type: string, rows: readonly (readonly number[])[]): Part {
  const data = Buffer.from(new Float32Array(rows.flat()).buffer);
  return { data, accessor: { componentType: FLOAT, count: rows.length, type }, target: VERTICES };
}

function trianglePart({ vertices, triangles }: Mesh): Part {
  const corners = triangles.flat();
  const isShort = vertices.length <= MAX_SHORT_INDEX;
  const { buffer } = isShort ? new Uint16Array(corners) : new Uint32Array(corners);
  const componentType = isShort ? UNSIGNED_SHORT : UNSIGNED_INT;
  return {
    data: padTo4(Buffer.from(buffer), 0),
    accessor: { componentType, count: corners.length, type: "SCALAR" },
    target: TRIANGLES,
  };
}

function joinChunks(json: Buffer, binary: Buffer): Buffer {
  const chunks = [chunk("JSON", padTo4(json, 0x20)), chunk("BIN\0", binary)];
  const header = Buffer.alloc(12);
  header.write("glTF", 0, "latin1");
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(header.length + sumOf(chunks, ({ length }) => length), 8);
  return Buffer.concat([header, ...chunks]);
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
