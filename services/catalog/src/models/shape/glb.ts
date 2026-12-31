import { z } from "zod";

import { RefusedModelError } from "./refused-model-error.ts";

const CHUNKS_START = 12;
const CHUNK_HEADER = 8;
const MAX_PARTS = 1000;

const count = z.number().int().nonnegative();
const real = z.number();
const vector = z.tuple([real, real, real]);
const zero = z.literal(0);
const accessorSchema = z.object({
  bufferView: count,
  byteOffset: count.default(0),
  componentType: z.number(),
  count,
  type: z.string(),
  sparse: z.undefined().optional(),
});
const viewSchema = z.object({
  buffer: zero,
  byteOffset: count.default(0),
  byteLength: count,
  byteStride: count.min(4).max(252).optional(),
});
const primitiveSchema = z.object({
  attributes: z.object({ POSITION: count, NORMAL: count, TEXCOORD_0: count }),
  indices: count,
  mode: z.literal(4).default(4),
  targets: z.undefined().optional(),
});
const nodeSchema = z.object({
  mesh: count.optional(),
  children: z.array(count).max(MAX_PARTS).default([]),
  matrix: z
    .tuple([real, real, real, zero, real, real, real, zero, real, real, real, zero, real, real, real, z.literal(1)])
    .optional(),
  translation: vector.default([0, 0, 0]),
  rotation: z.tuple([real, real, real, real]).default([0, 0, 0, 1]),
  scale: vector.default([1, 1, 1]),
  skin: z.undefined().optional(),
});
const descriptionSchema = z.object({
  asset: z.object({ version: z.string().startsWith("2.") }),
  extensionsRequired: z.array(z.unknown()).max(0).optional(),
  accessors: z.array(accessorSchema).max(MAX_PARTS),
  bufferViews: z.array(viewSchema).max(MAX_PARTS),
  buffers: z.array(z.object({ uri: z.undefined().optional() })).length(1),
  meshes: z.array(z.object({ primitives: z.array(primitiveSchema).max(MAX_PARTS) })).max(MAX_PARTS),
  nodes: z.array(nodeSchema).max(MAX_PARTS),
  scenes: z.array(z.object({ nodes: z.array(count).max(MAX_PARTS).default([]) })).min(1),
  scene: count.default(0),
});

export type Accessor = z.infer<typeof accessorSchema>;
export type Node = z.infer<typeof nodeSchema>;
export type Primitive = z.infer<typeof primitiveSchema>;
export type Glb = { description: z.infer<typeof descriptionSchema>; binary: Buffer };

export function openGlb(file: Buffer): Glb {
  const isGlb = file.length >= CHUNKS_START && file.toString("latin1", 0, 4) === "glTF";
  if (!isGlb || file.readUInt32LE(4) !== 2 || file.readUInt32LE(8) !== file.length) {
    throw new RefusedModelError("The shape isn't a whole glTF 2.0 binary.");
  }
  const json = readChunk(file, CHUNKS_START, "JSON");
  const binary = readChunk(file, CHUNKS_START + CHUNK_HEADER + json.length, "BIN\0");
  const { success, data } = descriptionSchema.safeParse(parseJson(json));
  if (!success) {
    throw new RefusedModelError("The shape isn't made of plain triangles with normals and a place on the texture.");
  }
  return { description: data, binary };
}

export function partAt<Part>(parts: readonly Part[], index: number): Part {
  const part = parts[index];
  if (part === undefined) {
    throw new RefusedModelError("The shape refers to a part it doesn't have.");
  }
  return part;
}

function readChunk(file: Buffer, start: number, kind: string): Buffer {
  const dataStart = start + CHUNK_HEADER;
  const isWhole = dataStart <= file.length && dataStart + file.readUInt32LE(start) <= file.length;
  if (!isWhole || file.toString("latin1", start + 4, dataStart) !== kind) {
    throw new RefusedModelError("The shape's file is cut off.");
  }
  return file.subarray(dataStart, dataStart + file.readUInt32LE(start));
}

function parseJson(json: Buffer): unknown {
  try {
    return JSON.parse(json.toString("utf8"));
  } catch {
    return null;
  }
}
