import { BoxGeometry, BufferGeometry } from "three";
import type { BufferAttribute, InterleavedBufferAttribute, Matrix4 } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

import type { ShownPiece, ShownProduct } from "../../../lib/plan/furniture/catalog.ts";
import { furniturePatches } from "../indoor-light/furniture-patches.ts";
import { LIGHT_SPOT, setPatches } from "../indoor-light/patches.ts";

export type FaceSpots = { x: Matrix4; y: Matrix4; z: Matrix4 };
export type LightBoxes = { shape: BufferGeometry; boxOf: ReadonlyMap<ShownPiece, number> };
type Spots = BufferAttribute | InterleavedBufferAttribute;
type Side = { start: number; across: number; along: number };
type Pair = [number, number];

const LOWEST = 0.02;
const CORNERS_ON_A_BOX = 24;
const CORNERS_IN_TRIANGLES = 36;
const SIDES: Record<keyof FaceSpots, [Side, Side]> = {
  x: [
    { start: 3, across: 2, along: 1 },
    { start: 6, across: 7, along: 4 },
  ],
  y: [
    { start: 8, across: 9, along: 10 },
    { start: 14, across: 15, along: 12 },
  ],
  z: [
    { start: 18, across: 19, along: 16 },
    { start: 23, across: 22, along: 21 },
  ],
};

export function boxAroundEach(pieces: ShownPiece[]): LightBoxes {
  const products = pieces.filter((piece) => piece.type === "product");
  const boxOf = new Map<ShownPiece, number>(products.map((product, box) => [product, box]));
  if (products.length === 0) {
    return { shape: new BufferGeometry(), boxOf };
  }
  const shape = mergeGeometries(products.map((product) => boxAround(product)));
  const placings = products.map(({ angle }) => ({ angle, corners: CORNERS_IN_TRIANGLES, blocksLight: false }));
  return { shape: setPatches(shape, furniturePatches(shape, placings)), boxOf };
}

export function readSpots({ shape }: LightBoxes, box: number, into: FaceSpots): FaceSpots {
  const spots = shape.getAttribute(LIGHT_SPOT);
  const first = box * CORNERS_ON_A_BOX;
  readSides(spots, first, SIDES.x, into.x);
  readSides(spots, first, SIDES.y, into.y);
  readSides(spots, first, SIDES.z, into.z);
  return into;
}

function readSides(spots: Spots, first: number, [front, back]: [Side, Side], into: Matrix4): void {
  const [one, other] = [spotsOnSide(spots, first, front), spotsOnSide(spots, first, back)];
  into.fromArray([
    ...one.start,
    ...other.start,
    ...one.across,
    ...other.across,
    ...one.along,
    ...other.along,
    0,
    0,
    0,
    0,
  ]);
}

function spotsOnSide(spots: Spots, first: number, side: Side): { start: Pair; across: Pair; along: Pair } {
  const start = first + side.start;
  return {
    start: [spots.getX(start), spots.getY(start)],
    across: between(spots, start, first + side.across),
    along: between(spots, start, first + side.along),
  };
}

function between(spots: Spots, from: number, to: number): Pair {
  return [spots.getX(to) - spots.getX(from), spots.getY(to) - spots.getY(from)];
}

function boxAround({ width, depth, height, at, angle }: ShownProduct): BufferGeometry {
  const tall = Math.max(height, LOWEST);
  return new BoxGeometry(width, tall, depth)
    .translate(0, tall / 2, 0)
    .rotateY(angle)
    .translate(at.x, 0, at.z);
}
