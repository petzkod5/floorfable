import { Box3, BufferGeometry, Color, Euler, Mesh, Vector3 } from "three";
import type { BufferAttribute, InterleavedBufferAttribute, Object3D } from "three";

import { itemAt } from "../../src/lib/item-at.ts";
import { PICTURE_SIZE } from "../../src/lib/plan/furniture/picture-of.ts";
import { fillTriangle } from "./fill-triangle.ts";
import type { Canvas, Corner } from "./fill-triangle.ts";

type Attribute = BufferAttribute | InterleavedBufferAttribute;
type Frame = { scale: number; left: number; top: number };

const FINER = 4;
const WIDTH = PICTURE_SIZE.width * FINER;
const HEIGHT = PICTURE_SIZE.height * FINER;
const MARGIN = 0.05;
const FROM_THE_SIDE = -0.5;
const FROM_ABOVE = 0.42;
const VIEW = new Euler(FROM_ABOVE, FROM_THE_SIDE, 0, "XYZ");
const LAMP = new Vector3(-0.45, 0.75, 0.6).normalize();
const FILL = new Vector3(0.8, 0.2, 0.5).normalize();
const AMBIENT = 0.5;
const LAMP_STRENGTH = 0.75;
const FILL_STRENGTH = 0.3;

export function drawModel(piece: Object3D | undefined): Canvas {
  const model = withFlatFaces(piece);
  const canvas = { width: WIDTH, height: HEIGHT, color: new Uint8Array(WIDTH * HEIGHT * 4), depth: emptyDepth() };
  const spots = turnedToCamera(model.getAttribute("position"));
  const normals = turnedToCamera(model.getAttribute("normal"));
  const colors = model.getAttribute("color");
  const frame = frameAround(spots);
  for (let start = 0; start < spots.length; start += 3) {
    const corners = [start, start + 1, start + 2].map((index) => place(itemAt(spots, index), frame));
    const paint = lit(new Color().fromBufferAttribute(asPlain(colors), start), itemAt(normals, start));
    fillTriangle(canvas, corners, paint);
  }
  return canvas;
}

function withFlatFaces(piece: Object3D | undefined): BufferGeometry {
  if (!(piece instanceof Mesh) || !(piece.geometry instanceof BufferGeometry)) {
    throw new TypeError("The furniture file lacks a piece.");
  }
  const model = piece.geometry.toNonIndexed();
  model.computeVertexNormals();
  return model;
}

function emptyDepth(): Float32Array {
  return new Float32Array(WIDTH * HEIGHT).fill(-Infinity);
}

function asPlain(attribute: Attribute): BufferAttribute {
  if ("isInterleavedBufferAttribute" in attribute) {
    throw new TypeError("The furniture's colors are mixed with other data.");
  }
  return attribute;
}

function turnedToCamera(attribute: Attribute): Vector3[] {
  return Array.from({ length: attribute.count }, (_, index) =>
    new Vector3().fromBufferAttribute(attribute, index).applyEuler(VIEW),
  );
}

function frameAround(spots: Vector3[]): Frame {
  const { min, max } = new Box3().setFromPoints(spots);
  const room = 1 - MARGIN * 2;
  const scale = Math.min((WIDTH * room) / (max.x - min.x), (HEIGHT * room) / (max.y - min.y));
  return { scale, left: (min.x + max.x) / 2 - WIDTH / 2 / scale, top: (min.y + max.y) / 2 + HEIGHT / 2 / scale };
}

function place({ x, y, z }: Vector3, { scale, left, top }: Frame): Corner {
  return { x: (x - left) * scale, y: (top - y) * scale, depth: z };
}

function lit(color: Color, normal: Vector3): [number, number, number] {
  const facing = normal.z < 0 ? normal.clone().negate() : normal;
  const light = AMBIENT + LAMP_STRENGTH * Math.max(0, facing.dot(LAMP)) + FILL_STRENGTH * Math.max(0, facing.dot(FILL));
  const { r: red, g: green, b: blue } = color.multiplyScalar(light).convertLinearToSRGB();
  return [toByte(red), toByte(green), toByte(blue)];
}

function toByte(share: number): number {
  return Math.round(Math.min(1, share) * 255);
}
