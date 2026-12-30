import type { BufferGeometry } from "three";

import type { ShownShower } from "../../../lib/plan/furniture/catalog.ts";
import { TUB_HEIGHT } from "../../../lib/plan/furniture/tubs.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import { hollowShape } from "../cabinets/hollow-shape.ts";
import type { Ring } from "../cabinets/hollow-shape.ts";
import { disc } from "../products/part-shapes.ts";

type Inset = { head: number; foot: number; side: number; round: number };
type Level = Inset & { height: number };

const EDGE = 0.01;
const FLOOR = 0.115;
const LIP = 0.012;
const DRAIN = { radius: 0.03, edge: 0.002, above: 0.004, fromEnd: 0.24 };
const STEPS_AROUND_CORNER = 6;
const QUARTER_TURN = Math.PI / 2;
const CORNERS: Spot[] = [
  { x: 1, z: 1 },
  { x: -1, z: 1 },
  { x: -1, z: -1 },
  { x: 1, z: -1 },
];
const OUTSIDE = { head: 0, foot: 0, side: 0, round: 0.004 };
const RIM = { head: 0.08, foot: 0.08, side: 0.075, round: 0.13 };
const UNDER_LIP = { head: 0.09, foot: 0.095, side: 0.085, round: 0.13 };
const BOTTOM = { head: 0.16, foot: 0.36, side: 0.16, round: 0.12 };
const WAY_DOWN = [
  { inward: 0, down: 0 },
  { inward: 0.17, down: 0.25 },
  { inward: 0.34, down: 0.5 },
  { inward: 0.5, down: 0.72 },
  { inward: 0.66, down: 0.88 },
  { inward: 0.83, down: 0.97 },
  { inward: 1, down: 1 },
];

export function tubBody(tub: ShownShower): BufferGeometry {
  const below = TUB_HEIGHT - LIP;
  const levels: Level[] = [
    { ...OUTSIDE, height: 0 },
    { ...OUTSIDE, height: TUB_HEIGHT - EDGE },
    { ...evenly(EDGE * 0.3), height: TUB_HEIGHT - EDGE * 0.3 },
    { ...evenly(EDGE), height: TUB_HEIGHT },
    { ...RIM, height: TUB_HEIGHT },
    ...WAY_DOWN.map(({ inward, down }) => ({
      ...between(UNDER_LIP, BOTTOM, inward),
      height: below - (below - FLOOR) * down,
    })),
    { ...middleOf(tub), height: FLOOR },
  ];
  return hollowShape(levels.map((level) => ringAt(tub, level)));
}

export function tubDrain({ width, fixedSide }: ShownShower): BufferGeometry {
  const { radius, edge, above, fromEnd } = DRAIN;
  const x = width / 2 - fromEnd;
  return disc({ radius, from: FLOOR, to: FLOOR + above, edge }, 0).translate(fixedSide === "left" ? -x : x, 0, 0);
}

function evenly(inset: number): Inset {
  return { head: inset, foot: inset, side: inset, round: OUTSIDE.round };
}

function middleOf({ width, depth }: ShownShower): Inset {
  return { head: width / 2, foot: width / 2, side: depth / 2, round: 0 };
}

function between(start: Inset, end: Inset, share: number): Inset {
  const mixed = (part: keyof Inset): number => start[part] + (end[part] - start[part]) * share;
  return { head: mixed("head"), foot: mixed("foot"), side: mixed("side"), round: mixed("round") };
}

function ringAt({ width, depth, fixedSide }: ShownShower, { head, foot, side, round, height }: Level): Ring {
  const [left, right] = fixedSide === "left" ? [head, foot] : [foot, head];
  const middle = (left - right) / 2;
  const reach = { x: (width - left - right) / 2 - round, z: depth / 2 - side - round };
  const outline = CORNERS.flatMap((corner, quarter) =>
    Array.from({ length: STEPS_AROUND_CORNER + 1 }, (_, step) => {
      const turn = (quarter + step / STEPS_AROUND_CORNER) * QUARTER_TURN;
      return {
        x: middle + corner.x * reach.x + round * Math.cos(turn),
        z: corner.z * reach.z + round * Math.sin(turn),
      };
    }),
  );
  return { outline, height };
}
