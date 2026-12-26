import type { BufferGeometry } from "three";

import type { ShownProduct } from "../../../lib/plan/furniture/catalog.ts";
import { tube } from "./drawn-shapes.ts";
import { nearest } from "./nearest.ts";
import { box } from "./part-shapes.ts";
import type { Triple } from "./part-shapes.ts";
import { METERS_PER_INCH } from "./product-model.ts";
import type { ProductModel } from "./product-model.ts";

const MODULE_TURN = 0.182;
const BACK_RADIUS = 183;
const FRONT_RADIUS = 147;
const DEPTH = BACK_RADIUS - FRONT_RADIUS;
const MIDDLE_RADIUS = FRONT_RADIUS + DEPTH / 2;
const MODULE_WIDTH = 29.8;
const MODULE_COUNTS: [number, ...number[]] = [1, 2, 3, 4, 5, 6, 7, 8];

export function milesModules(product: ShownProduct): ProductModel {
  const count = modulesIn(product);
  const turns = Array.from({ length: count }, (_, index) => (index - (count - 1) / 2) * MODULE_TURN);
  const inEach = (parts: () => BufferGeometry[]): BufferGeometry[] =>
    turns.flatMap((turn) => parts().map((part) => part.translate(0, 0, -MIDDLE_RADIUS).rotateY(turn)));
  return {
    recolored: "cloth",
    layers: () => [
      { color: "#c9b8a8", finish: "cloth", parts: inEach(cushions) },
      { color: "#c4c5c9", finish: "metal", parts: inEach(frame) },
    ],
  };
}

function modulesIn(product: ShownProduct): number {
  const [width, depth] = [product.width / METERS_PER_INCH, product.depth / METERS_PER_INCH];
  const farness = (count: number): number => {
    const half = (count * MODULE_TURN) / 2;
    const toBack = Math.abs(width - 2 * BACK_RADIUS * Math.sin(half));
    const toFront = Math.abs(width - 2 * FRONT_RADIUS * Math.sin(half));
    return Math.min(toBack, toFront) + Math.abs(depth - (BACK_RADIUS - FRONT_RADIUS * Math.cos(half)));
  };
  return nearest(MODULE_COUNTS, farness);
}

function cushions(): BufferGeometry[] {
  return [
    narrowToFront(box([MODULE_WIDTH, 16.4, DEPTH], [0, 1.2, 0], { round: 3, puff: 0.9 })),
    narrowToFront(box([MODULE_WIDTH, 14, 8.5], [0, 16.2, 6.4 - DEPTH / 2], { round: 2.8, puff: 0.8, tilt: -0.2 })),
  ];
}

function frame(): BufferGeometry[] {
  const back = -DEPTH / 2;
  const half: Triple[] = [
    [11, 0.6, 12],
    [12.6, 0.6, back + 3],
    [12.6, 1.4, back + 0.6],
    [12.4, 4, back - 0.3],
    [10.6, 21, back - 0.6],
    [9.6, 23.4, back - 0.6],
    [7.6, 24.2, back - 0.6],
  ];
  const other = half.toReversed().map(([x, y, z]): Triple => [-x, y, z]);
  return [tube([...half, [0, 23.5, back - 0.6], ...other], 0.5)];
}

function narrowToFront(shape: BufferGeometry): BufferGeometry {
  const corners = shape.getAttribute("position");
  for (let corner = 0; corner < corners.count; corner++) {
    corners.setX(corner, corners.getX(corner) * (1 - corners.getZ(corner) / MIDDLE_RADIUS));
  }
  return shape;
}
