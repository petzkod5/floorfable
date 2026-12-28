import { expect, it } from "vitest";

import { makeBox, withParts } from "../../../test/support/make-box.ts";
import { readShape } from "./read-shape.ts";
import { RefusedModelError } from "./refused-model-error.ts";

const BOX = makeBox({ x: 1, y: 1, z: 1 });
const BINARY_START = 28 + BOX.readUInt32LE(12);
const VIEW = { buffer: 0, byteOffset: 0, byteLength: 288 };
const HUGE = { bufferView: 0, componentType: 5126, count: 1e15, type: "VEC3" };
const PRIMITIVE = { attributes: { POSITION: 0, NORMAL: 1, TEXCOORD_0: 2 }, indices: 3 };
const MANY_NODES = Array.from({ length: 999 }, () => ({ mesh: 0 }));

function withBytes(change: (file: Buffer) => void): Buffer {
  const file = Buffer.from(BOX);
  change(file);
  return file;
}

function isRefused(file: Buffer): boolean {
  try {
    readShape(file);
    return false;
  } catch (error) {
    return error instanceof RefusedModelError;
  }
}

it("refuses hostile and damaged files", () => {
  const files = {
    "cut off": BOX.subarray(0, 200),
    "a part inside itself": withParts(BOX, { nodes: [{ mesh: 0, children: [0] }] }),
    "a few triangles drawn very often": withParts(BOX, {
      nodes: [{ children: MANY_NODES.map((_, index) => index + 1) }, ...MANY_NODES],
      meshes: [{ primitives: [PRIMITIVE, PRIMITIVE] }],
    }),
    "a slanted matrix": withParts(BOX, {
      nodes: [{ mesh: 0, matrix: [1, 0, 0, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 0, 0, 1] }],
    }),
    "a huge list": withParts(BOX, {
      accessors: [HUGE, HUGE, HUGE, { ...HUGE, type: "SCALAR", componentType: 5125 }],
    }),
    "data that isn't there": withParts(BOX, { bufferViews: [VIEW, VIEW, VIEW, { ...VIEW, byteOffset: 1e9 }] }),
    "a needed extension": withParts(BOX, { extensionsRequired: ["KHR_draco_mesh_compression"] }),
    "a point that isn't a number": withBytes((file) => {
      file.writeFloatLE(Number.NaN, BINARY_START);
    }),
    "a corner that doesn't exist": withBytes((file) => {
      file.writeUInt16LE(24, file.length - 2);
    }),
  };
  const accepted = Object.entries(files).filter(([, file]) => !isRefused(file));
  expect(accepted.map(([name]) => name)).toEqual([]);
  expect(readShape(BOX).triangles).toHaveLength(12);
});
