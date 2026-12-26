import type { BufferGeometry } from "three";

import { box } from "./part-shapes.ts";
import type { ProductModel } from "./product-model.ts";

type Corner = [number, number];

const LENGTH = 84;
const WIDTH = 63;
const RINGS = 9;
const BETWEEN_RINGS = 3.15;
const FROM_EDGE = 1.8;
const STRIPE = 1.25;
const NOTCH = 2.6;
const STEP = 2.4;
const PILE = 0.62;
const RAISED = 0.13;

export const FELIX_RUG: ProductModel = {
  recolored: "cloth",
  layers: () => [
    { color: "#c3b5a2", finish: "cloth", parts: [box([WIDTH, PILE, LENGTH], [0, 0, 0])] },
    { color: "#f3ede1", finish: "painted", parts: Array.from({ length: RINGS }, (_, ring) => stripesOf(ring)).flat() },
  ],
};

function stripesOf(ring: number): BufferGeometry[] {
  const quarter = quarterOf(ring);
  const pairs = quarter.slice(1).map((corner, index): [Corner, Corner] => [quarter[index] ?? corner, corner]);
  return [
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ].flatMap(([along = 1, across = 1]) =>
    pairs.map(([[fromX, fromZ], [toX, toZ]]) =>
      box(
        [Math.abs(toZ - fromZ) + STRIPE, RAISED, Math.abs(toX - fromX) + STRIPE],
        [(across * (fromZ + toZ)) / 2, PILE, (along * (fromX + toX)) / 2],
      ),
    ),
  );
}

function quarterOf(ring: number): Corner[] {
  const end = LENGTH / 2 - FROM_EDGE - ring * BETWEEN_RINGS;
  const side = WIDTH / 2 - FROM_EDGE - ring * BETWEEN_RINGS;
  const notched = ring < RINGS - 1 ? side - NOTCH : side;
  const inner = Math.min(1.6 + ring * 2.7, end - 1);
  const outer = inner + 6;
  const corner: Corner[] =
    ring > 2 && outer < end - 2
      ? [
          [end, side - STEP],
          [outer, side - STEP],
          [outer, side],
        ]
      : [[end, side]];
  return [[end, 0], ...corner, [inner, side], [inner, notched], [0, notched]];
}
