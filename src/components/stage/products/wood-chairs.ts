import type { BufferGeometry } from "three";

import { bentStrip } from "./drawn-shapes.ts";
import type { Flat } from "./drawn-shapes.ts";
import { box, leg } from "./part-shapes.ts";
import { onBothSides } from "./product-model.ts";
import type { ProductModel } from "./product-model.ts";

const FELIX_ARM: Flat[] = [
  [15.6, 0],
  [12.6, 8],
  [9.8, 16],
  [8.4, 19.2],
  [5.6, 20.8],
  [2, 20.9],
  [-6, 19.8],
  [-10.6, 18.9],
  [-13, 17.3],
  [-13.7, 14],
  [-13.9, 7],
  [-14.1, 0],
];

export const FELIX_CHAIR: ProductModel = {
  recolored: "cloth",
  layers: () => [
    {
      color: "#d9d0c4",
      finish: "cloth",
      parts: [
        box([23.4, 7.4, 26], [0, 8.6, 2.4], { round: 2.4, puff: 0.5, tilt: 0.1 }),
        box([23.2, 23.5, 5.6], [0, 7.6, -11.2], { round: 1.9, puff: 0.4, tilt: -0.3 }),
      ],
    },
    {
      color: "#5b3526",
      finish: "wood",
      parts: onBothSides((side) => [bentStrip(FELIX_ARM, { x: side * 12.75, width: 2, thick: 1.3 })]),
    },
  ],
};

const EIM_SLATS = [18, 21.6, 25.2, 28.8];

export const EIM_CHAIR: ProductModel = {
  recolored: "cloth",
  layers: () => [
    {
      color: "#b9a684",
      finish: "cloth",
      parts: [
        box([23.6, 6, 25], [0, 13.6, 2.2], { round: 1.6, puff: 0.7, tilt: 0.05 }),
        box([23, 17, 6], [0, 16.6, -9.6], { round: 2.2, puff: 1, tilt: -0.24 }),
      ],
    },
    { color: "#5f3d2b", finish: "wood", parts: eimFrame() },
  ],
};

function eimFrame(): BufferGeometry[] {
  return [
    ...onBothSides((side) => [
      leg([0.95, 0.6, 21.4], [side * 12.6, 13.2]),
      leg([0.95, 0.6, 12], [side * 12.4, -12.6]),
      box([1.6, 3, 27], [side * 12.4, 10.4, 0], { tilt: 0.05 }),
      box([2.5, 1, 29.5], [side * 12.75, 21.6, 1], { round: 0.3, tilt: 0.05 }),
      box([1.7, 22, 1.8], [side * 11.6, 10, -13.8], { tilt: -0.2 }),
    ]),
    box([25.6, 2.2, 1.6], [0, 9.8, 13.6]),
    box([25.6, 2.6, 1.6], [0, 11, -12]),
    ...EIM_SLATS.map((y) => box([22.6, 2, 0.8], [0, y, -13.8 - (y - 20) * 0.2], { tilt: -0.2 })),
  ];
}

const BURR_ARM: Flat[] = [
  [15, 0],
  [12.4, 9],
  [10.2, 16.4],
  [8.8, 18.6],
  [6, 19.6],
  [0, 20.4],
  [-8, 21.5],
  [-15, 22.4],
];
const BURR_REAR_LEG: Flat[] = [
  [3.4, 19.6],
  [0.4, 17.4],
  [-2.4, 13.4],
  [-8, 6.6],
  [-13.6, 0],
];

export const BURR_CHAIR: ProductModel = {
  recolored: "cloth",
  layers: () => [
    {
      color: "#d8d2c6",
      finish: "cloth",
      parts: [
        box([22, 7.4, 25], [0, 9, 1.6], { round: 1.5, puff: 0.5, tilt: 0.07 }),
        box([21.8, 20, 5.4], [0, 8.6, -11], { round: 1.9, puff: 0.5, tilt: -0.26 }),
      ],
    },
    {
      color: "#cfae82",
      finish: "wood",
      parts: [
        ...onBothSides((side) => [
          bentStrip(BURR_ARM, { x: side * 12.1, width: 1.7, thick: 2.2 }),
          bentStrip(BURR_REAR_LEG, { x: side * 12.1, width: 1.7, thick: 2 }),
        ]),
        box([25.9, 2.2, 1.5], [0, 21.2, -14.8]),
      ],
    },
  ],
};
