import { z } from "zod";

import { BrokenModelError } from "../broken-model-error.ts";

export type Accessor = z.infer<typeof accessorSchema>;
export type BufferView = z.infer<typeof viewSchema>;
export type Glb = { scene: z.infer<typeof sceneSchema>; binary: Buffer };

const CHUNKS_START = 12;
const CHUNK_HEADER = 8;
const MAX_JSON_BYTES = 4 * 1024 * 1024;

const count = z.number().int().nonnegative();
const accessorSchema = z.object({
  bufferView: count,
  byteOffset: count.default(0),
  componentType: z.number(),
  count: count.positive(),
  type: z.string(),
  normalized: z.literal(false).optional(),
  sparse: z.undefined().optional(),
});
const viewSchema = z.object({
  buffer: z.literal(0),
  byteOffset: count.default(0),
  byteLength: count.positive(),
  byteStride: count.min(4).max(252).optional(),
});
const primitiveSchema = z.object({
  attributes: z.object({ POSITION: count, NORMAL: count, TEXCOORD_0: count }),
  indices: count,
  mode: z.literal(4).default(4),
  material: count.optional(),
});
const nodeSchema = z.object({
  mesh: z.literal(0),
  matrix: z.undefined().optional(),
  translation: z.undefined().optional(),
  rotation: z.undefined().optional(),
  scale: z.undefined().optional(),
});
const materialSchema = z.object({
  pbrMetallicRoughness: z.object({ baseColorTexture: z.object({ index: count }).optional() }).optional(),
});
const sceneSchema = z.object({
  asset: z.object({ version: z.string().startsWith("2.") }),
  extensionsRequired: z.array(z.string()).max(0).optional(),
  accessors: z.array(accessorSchema).max(100),
  bufferViews: z.array(viewSchema).max(100),
  buffers: z.array(z.object({ uri: z.undefined().optional() })).length(1),
  meshes: z.array(z.object({ primitives: z.array(primitiveSchema).length(1) })).length(1),
  nodes: z.array(nodeSchema).length(1),
  materials: z.array(materialSchema).max(1).default([]),
  textures: z
    .array(z.object({ source: count }))
    .max(10)
    .default([]),
  images: z
    .array(z.object({ bufferView: count }))
    .max(10)
    .default([]),
});

export function openGlb(file: Buffer): Glb {
  const isGlb = file.length > CHUNKS_START + CHUNK_HEADER && file.toString("latin1", 0, 4) === "glTF";
  if (!isGlb || file.readUInt32LE(4) !== 2 || file.readUInt32LE(8) !== file.length) {
    throw new BrokenModelError("The shape isn't a whole glTF 2.0 binary.");
  }
  const json = readChunk(file, CHUNKS_START, "JSON");
  const binary = readChunk(file, CHUNKS_START + CHUNK_HEADER + json.length, "BIN\0");
  if (json.length > MAX_JSON_BYTES) {
    throw new BrokenModelError("The shape's description is too long.");
  }
  const { success, data } = sceneSchema.safeParse(parseJson(json));
  if (!success) {
    throw new BrokenModelError("The shape isn't one plain mesh with normals and a place on the texture.");
  }
  return { scene: data, binary };
}

export function sliceView({ scene, binary }: Glb, index: number): Buffer {
  const view = scene.bufferViews.at(index);
  if (!view || view.byteOffset + view.byteLength > binary.length) {
    throw new BrokenModelError("The shape points to data that isn't there.");
  }
  return binary.subarray(view.byteOffset, view.byteOffset + view.byteLength);
}

function readChunk(file: Buffer, start: number, kind: string): Buffer {
  const dataStart = start + CHUNK_HEADER;
  const isWhole = dataStart <= file.length && dataStart + file.readUInt32LE(start) <= file.length;
  if (!isWhole || file.toString("latin1", start + 4, dataStart) !== kind) {
    throw new BrokenModelError("The shape's file is cut off.");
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
