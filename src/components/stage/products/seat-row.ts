import type { BufferGeometry } from "three";

import type { SeatEnd } from "../../../lib/plan/furniture/seat-layout.ts";
import { box, leg, roller } from "./part-shapes.ts";
import type { SeatStyle } from "./seat-styles.ts";

export type SeatParts = { cloth: BufferGeometry[]; wood: BufferGeometry[] };
export type Row = {
  seats?: number | undefined;
  width: number;
  depth: number;
  left: SeatEnd;
  right: SeatEnd;
  leftReach: number;
  rightReach: number;
};
export type Heights = { seat: number; top: number; style: SeatStyle };
type Chaise = { x: number; width: number; reach: number };
type Bay = { x: number; width: number };

const BACK_THICKNESS = 0.13;
const PILLOW_THICKNESS = 0.2;
const CUSHION = 0.17;
const GAP = 0.006;
const LEG_INSET = 0.09;

export function seatRow(row: Row, heights: Heights): SeatParts {
  const { seat, style } = heights;
  const front = row.depth / 2;
  const bays = baysOf(row, style);
  const cloth = [
    backPanel(row, heights),
    ...bays.flatMap((bay) => {
      const back = -front + BACK_THICKNESS;
      const long = row.depth - BACK_THICKNESS;
      const middle = back + long / 2;
      const base = seat - CUSHION - style.legHeight;
      return [
        box([bay.width, base, long - 0.02], [bay.x, style.legHeight, middle], { round: 0.02 }),
        box([bay.width - GAP, CUSHION, long], [bay.x, seat - CUSHION, middle], {
          round: 0.045,
          puff: 0.02 * style.looseness,
        }),
        pillow(bay, back, heights),
      ];
    }),
    ...chaisesOf(row, bays).flatMap((chaise) => chaiseFront(chaise, row, heights)),
    ...endPart(row.left, -1, { row, heights }),
    ...endPart(row.right, 1, { row, heights }),
  ];
  return { cloth, wood: legsUnder(row, chaisesOf(row, bays), style) };
}

export function footstool(width: number, depth: number, { seat, style }: Heights): SeatParts {
  const base = Math.max(0.05, seat - CUSHION - style.legHeight);
  return {
    cloth: [
      box([width, base, depth], [0, style.legHeight, 0], { round: 0.025 }),
      box([width, CUSHION, depth], [0, style.legHeight + base, 0], { round: 0.05, puff: 0.02 }),
    ],
    wood: legsAt(width / 2 - LEG_INSET, [-depth / 2 + LEG_INSET, depth / 2 - LEG_INSET], style),
  };
}

function baysOf(row: Row, style: SeatStyle): Bay[] {
  const start = -row.width / 2 + endWidth(row.left, style);
  const inner = row.width / 2 - endWidth(row.right, style) - start;
  const count = row.seats ?? Math.max(1, Math.round(inner / style.cushionWidth));
  const width = inner / count;
  return Array.from({ length: count }, (_, index) => ({ x: start + (index + 0.5) * width, width }));
}

function chaisesOf({ width, leftReach, rightReach }: Row, bays: Bay[]): Chaise[] {
  const [first, last] = [bays.at(0), bays.at(-1)];
  const left = first ? first.x + first.width / 2 : 0;
  const right = last ? last.x - last.width / 2 : 0;
  return [
    { x: (left - width / 2) / 2, width: left + width / 2, reach: leftReach },
    { x: (right + width / 2) / 2, width: width / 2 - right, reach: rightReach },
  ].filter(({ reach }) => reach > 0);
}

function chaiseFront({ x, width, reach }: Chaise, { depth }: Row, { seat, style }: Heights): BufferGeometry[] {
  const middle = (depth + reach) / 2;
  const base = seat - CUSHION - style.legHeight;
  return [
    box([width, base, reach - 0.01], [x, style.legHeight, middle], { round: 0.02 }),
    box([width, CUSHION, reach], [x, seat - CUSHION, middle], { round: 0.045, puff: 0.02 * style.looseness }),
  ];
}

function endWidth(end: SeatEnd, style: SeatStyle): number {
  if (end === "open") {
    return 0;
  }
  return end === "arm" ? style.armWidth : BACK_THICKNESS;
}

function backPanel({ width, depth }: Row, { top, style }: Heights): BufferGeometry {
  const height = top * 0.92 - style.legHeight;
  const round = style.arm === "soft" ? 0.06 : 0.025;
  return box([width - GAP, height, BACK_THICKNESS], [0, style.legHeight, (BACK_THICKNESS - depth) / 2], { round });
}

function pillow({ x, width }: Bay, back: number, { seat, top, style }: Heights): BufferGeometry {
  const height = top - seat;
  const loose = style.looseness;
  return box([width - GAP, height, PILLOW_THICKNESS], [x, seat - 0.01, back + PILLOW_THICKNESS / 2 + 0.02], {
    round: 0.035 + 0.035 * loose,
    puff: 0.035 * loose,
    tilt: -0.12,
  });
}

function endPart(end: SeatEnd, side: -1 | 1, { row, heights }: { row: Row; heights: Heights }): BufferGeometry[] {
  const { top, seat, style } = heights;
  const x = side * (row.width / 2 - endWidth(end, style) / 2);
  if (end === "open") {
    return [];
  }
  if (end === "back") {
    return [
      box([BACK_THICKNESS, top * 0.92 - style.legHeight, row.depth], [x, style.legHeight, 0], { round: 0.025 }),
      box(
        [PILLOW_THICKNESS, top - seat, row.depth - PILLOW_THICKNESS - BACK_THICKNESS],
        [x - side * 0.17, seat - 0.01, (PILLOW_THICKNESS + BACK_THICKNESS) / 2],
        { round: 0.035 + 0.035 * style.looseness, puff: 0.035 * style.looseness, roll: side * -0.12 },
      ),
    ];
  }
  return armAt(x, Math.max(seat + 0.08, top * style.armHeight), { depth: row.depth, style });
}

function armAt(x: number, top: number, { depth, style }: { depth: number; style: SeatStyle }): BufferGeometry[] {
  const { arm, armWidth: width, legHeight } = style;
  const height = top - legHeight;
  if (arm === "rolled") {
    const radius = width * 0.62;
    return [
      box([width * 0.8, height - radius, depth * 0.94], [x, legHeight, 0], { round: 0.02 }),
      roller([depth * 0.94, radius], [x, top - radius, 0]),
    ];
  }
  if (arm === "sloped") {
    return [slope(box([width, height, depth], [x, legHeight, 0], { round: 0.03 }), legHeight, depth)];
  }
  const round = arm === "soft" ? Math.min(width * 0.45, 0.11) : 0.03;
  return [box([width, height, depth], [x, legHeight, 0], { round, puff: arm === "soft" ? 0.015 : 0 })];
}

function slope(shape: BufferGeometry, floor: number, depth: number): BufferGeometry {
  const corners = shape.getAttribute("position");
  for (let corner = 0; corner < corners.count; corner++) {
    const forward = corners.getZ(corner) / depth + 0.5;
    corners.setY(corner, floor + (corners.getY(corner) - floor) * (1 - 0.26 * Math.min(1, forward * 1.3)));
  }
  return shape;
}

function legsUnder({ width, depth }: Row, chaises: Chaise[], style: SeatStyle): BufferGeometry[] {
  const ends = [-depth / 2 + LEG_INSET, depth / 2 - LEG_INSET];
  return [
    ...legsAt(width / 2 - LEG_INSET, ends, style),
    ...chaises.flatMap((bay) =>
      legsAt(bay.width / 2 - LEG_INSET, [depth / 2 + bay.reach - LEG_INSET], style).map((shape) =>
        shape.translate(bay.x, 0, 0),
      ),
    ),
  ];
}

function legsAt(reach: number, ends: number[], { legs, legHeight }: SeatStyle): BufferGeometry[] {
  if (legs === "plinth" && ends.length > 1) {
    const [back = 0, front = 0] = ends;
    return [box([reach * 2, legHeight, front - back], [0, 0, (front + back) / 2])];
  }
  const thick = legs === "block" ? 0.09 : 0.05;
  return ends.flatMap((z) =>
    [-reach, reach].map((x) =>
      legs === "tapered" ? leg([0.026, 0.014, legHeight], [x, z]) : box([thick, legHeight, thick], [x, 0, z]),
    ),
  );
}
