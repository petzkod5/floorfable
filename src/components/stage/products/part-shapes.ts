import {
  BoxGeometry,
  BufferAttribute,
  CylinderGeometry,
  Euler,
  ExtrudeGeometry,
  LatheGeometry,
  Shape,
  Vector2,
} from "three";
import type { BufferGeometry } from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";

import type { Spot } from "../../../lib/plan/geometry.ts";

export type Triple = [number, number, number];
type Turns = { tilt?: number; roll?: number; turn?: number };
type Softness = Turns & { round?: number; puff?: number };
type Disc = { radius: number; from: number; to: number; edge: number; puff?: number };

const CORNER_STEPS = 2;
const PUFF_STEPS = 2;
const ROUND_SIDES = 14;
const DISC_SIDES = 40;
const DISC_EDGE_STEPS = 4;

export function box(size: Triple, [x, y, z]: Triple, { round = 0, puff = 0, ...turns }: Softness = {}): BufferGeometry {
  const shape = round > 0 ? softBox(size, round, puff) : new BoxGeometry(...size);
  return finishPart(shape, [x, y + size[1] / 2, z], turns);
}

export function pillar(outline: Spot[], { from, to }: { from: number; to: number }): BufferGeometry {
  const shape = new Shape(outline.map(({ x, z }) => new Vector2(x, -z)));
  const upright = new ExtrudeGeometry(shape, { depth: to - from, bevelEnabled: false });
  return finishPart(upright, [0, from, 0], { tilt: -Math.PI / 2 });
}

export function rod([length, radius]: [number, number], at: Triple, roll = 0): BufferGeometry {
  return finishPart(new CylinderGeometry(radius, radius, length, 6), at, { roll: Math.PI / 2 + roll });
}

export function roller([length, radius]: [number, number], at: Triple): BufferGeometry {
  return finishPart(new CylinderGeometry(radius, radius, length, ROUND_SIDES * 2), at, { tilt: Math.PI / 2 });
}

export function leg([top, bottom, height]: Triple, [x, z]: [number, number]): BufferGeometry {
  return finishPart(new CylinderGeometry(top, bottom, height, ROUND_SIDES), [x, height / 2, z]);
}

export function disc({ radius, from, to, edge, puff = 0 }: Disc, z: number): BufferGeometry {
  const inner = radius - edge;
  const quarter = Array.from({ length: DISC_EDGE_STEPS + 1 }, (_, step) => (step / DISC_EDGE_STEPS) * (Math.PI / 2));
  const under = quarter.map(
    (angle) => new Vector2(inner + Math.sin(angle) * edge, from + edge - Math.cos(angle) * edge),
  );
  const over = quarter.map((angle) => new Vector2(inner + Math.cos(angle) * edge, to - edge + Math.sin(angle) * edge));
  const crown = [new Vector2(radius / 2, to + puff * 0.8), new Vector2(0, to + puff)];
  return finishPart(new LatheGeometry([new Vector2(0, from), ...under, ...over, ...crown], DISC_SIDES), [0, 0, z]);
}

export function finishPart(shape: BufferGeometry, at: Triple = [0, 0, 0], turns: Turns = {}): BufferGeometry {
  const { tilt = 0, roll: rolled = 0, turn = 0 } = turns;
  const { x, y, z } = new Euler(tilt, turn, rolled);
  shape
    .rotateZ(z)
    .rotateY(y)
    .rotateX(x)
    .translate(...at);
  shape.deleteAttribute("uv");
  return shape.index ? shape.toNonIndexed() : shape;
}

function softBox(size: Triple, wanted: number, puff: number): BufferGeometry {
  const round = Math.min(wanted, ...size.map((side) => side * 0.499));
  const steps = CORNER_STEPS * 2 + (puff > 0 ? PUFF_STEPS : 1);
  const shape = new BoxGeometry(2, 2, 2, steps, steps, steps);
  const corners = shape.getAttribute("position");
  const points = Array.from({ length: corners.count }, (_, index) =>
    softPoint([corners.getX(index), corners.getY(index), corners.getZ(index)], { size, round, puff, steps }),
  );
  shape.setAttribute("position", new BufferAttribute(new Float32Array(points.flat()), 3));
  shape.deleteAttribute("normal");
  shape.deleteAttribute("uv");
  const smooth = mergeVertices(shape);
  smooth.computeVertexNormals();
  return smooth;
}

type SoftBox = { size: Triple; round: number; puff: number; steps: number };

function softPoint(place: Triple, { size, round, puff, steps }: SoftBox): Triple {
  const half = mapTriple(size, (side) => side / 2);
  const flat = mapTriple(place, (share, axis) => spread(share, { half: half[axis], round, steps }));
  const core = mapTriple(flat, (part, axis) => clamp(part, half[axis] - round));
  const out = mapTriple(flat, (part, axis) => part - core[axis]);
  const length = Math.hypot(...out);
  const thin = size.indexOf(Math.min(...size));
  const [alongX, alongY, alongZ] = mapTriple(flat, (part, axis) => (axis === thin ? 1 : 1 - (part / half[axis]) ** 2));
  const swell = puff * alongX * alongY * alongZ;
  return mapTriple(out, (part, axis) => core[axis] + (part / length) * (round + (axis === thin ? swell : 0)));
}

function spread(share: number, { half, round, steps }: { half: number; round: number; steps: number }): number {
  const step = Math.round(((Math.abs(share) + 1) / 2) * steps);
  const intoCorner = step - (steps - CORNER_STEPS);
  const flat = half - round;
  const reach =
    intoCorner >= 0
      ? flat + round * Math.tan(((intoCorner / CORNER_STEPS) * Math.PI) / 4)
      : (flat * (2 * step - steps)) / (steps - 2 * CORNER_STEPS);
  return Math.sign(share) * reach;
}

function clamp(value: number, most: number): number {
  return Math.max(-most, Math.min(most, value));
}

function mapTriple([x, y, z]: Triple, change: (part: number, axis: 0 | 1 | 2) => number): Triple {
  return [change(x, 0), change(y, 1), change(z, 2)];
}
