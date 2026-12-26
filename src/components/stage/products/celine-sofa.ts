import { curveOf, slab } from "./drawn-shapes.ts";
import type { Flat } from "./drawn-shapes.ts";
import type { ProductModel } from "./product-model.ts";
import { drum } from "./round-shapes.ts";
import { wall } from "./wall.ts";
import type { Section, Stop } from "./wall.ts";

const OUTLINE: Flat[] = [
  [-43.5, 0],
  [-39, -14],
  [-26, -21.5],
  [-6, -22],
  [16, -18.5],
  [34, -13],
  [43.5, 1],
  [38, 17],
  [24, 21.5],
  [8, 15],
  [-6, 12],
  [-20, 17],
  [-34, 20],
  [-42, 12],
];
const AROUND = 144;
const BEFORE_START = 14;
const AFTER_START = 44;
const FOOT = 3.8;
const SEAT_TOP = 17;
const TOP = 27;
const ROUNDING = [0, 1, 2, 3].map((step) => (step / 3) * (Math.PI / 2));

export const CELINE_SOFA: ProductModel = {
  recolored: "cloth",
  layers: () => {
    const outline = outlinePath();
    const seat = outline.map(({ x, z }): Flat => [x * 0.985, z * 0.97]);
    const back = [...outline.slice(-BEFORE_START), ...outline.slice(0, AFTER_START)];
    return [
      {
        color: "#8b6f66",
        finish: "cloth",
        parts: [slab(seat, { from: FOOT, to: SEAT_TOP, round: 3.4 }), wall(back, backSection)],
      },
      {
        color: "#a9713f",
        finish: "wood",
        parts: [drum([38, 4.2, 29], [-22, 0, -1.5], 0.3), drum([29, 4.2, 25], [23, 0, 3.5], 0.3)],
      },
    ];
  },
};

function outlinePath(): Stop[] {
  const loop = curveOf(
    OUTLINE.map(([x, z]) => [x, 0, z]),
    true,
  );
  return Array.from({ length: AROUND }, (_, step) => {
    const { x, z } = loop.getPointAt(step / AROUND);
    const along = loop.getTangentAt(step / AROUND);
    return { x, z, facing: Math.atan2(along.z, along.x) - Math.PI / 2 };
  });
}

function backSection(share: number): Section {
  const rise = Math.sin((Math.min(1, share / 0.62) * Math.PI) / 2);
  const end = Math.sqrt(1 - (1 - Math.min(1, (1 - share) / 0.09)) ** 2);
  const top = SEAT_TOP - 2 + (TOP - SEAT_TOP + 2) * rise ** 1.2 * (0.7 + 0.3 * end);
  const thick = 2 + 6 * Math.sqrt(rise * end);
  const sunk = 3.6 * (1 - rise);
  const foot = FOOT + 4 * (1 - rise);
  const edge = Math.min(3, thick * 0.45);
  return [
    [sunk, foot],
    ...ROUNDING.map((angle): Flat => [sunk + edge - Math.cos(angle) * edge, top - edge + Math.sin(angle) * edge]),
    ...ROUNDING.map((angle): Flat => [
      sunk + thick - edge + Math.sin(angle) * edge,
      top - edge + Math.cos(angle) * edge,
    ]),
    [sunk + thick, foot],
  ];
}
