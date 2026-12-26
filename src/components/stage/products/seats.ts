import type { BufferGeometry } from "three";

import { barrelBack } from "./barrel-back.ts";
import { box, disc, leg, rod, roller } from "./part-shapes.ts";
import { atCorners, onBothSides, SIDES } from "./product-model.ts";
import type { ProductModel } from "./product-model.ts";

export const RIO_OTTOMAN: ProductModel = {
  recolored: "cloth",
  layers: () => [
    {
      color: "#cfc6b9",
      finish: "cloth",
      parts: [
        box([36, 8, 24], [0, 1.8, 0], { round: 1 }),
        box([36.4, 8, 24.4], [0, 9.9, 0], { round: 1.8, puff: 0.9 }),
      ],
    },
    {
      color: "#6b3a20",
      finish: "wood",
      parts: atCorners([12.5, 9.5], (x, z) => box([7, 1.9, 3], [x, 0, z])),
    },
  ],
};

export const CLARA_CHAIR: ProductModel = {
  recolored: "cloth",
  layers: () => [
    {
      color: "#a8978a",
      finish: "cloth",
      parts: [
        barrelBack(),
        disc({ radius: 15.6, from: 1, to: 12.4, edge: 0.8 }, 0),
        disc({ radius: 13.6, from: 12.5, to: 18.6, edge: 1.8, puff: 0.5 }, 2.1),
      ],
    },
    { color: "#2a2725", finish: "painted", parts: [disc({ radius: 12, from: 0, to: 1, edge: 0.1 }, 0)] },
  ],
};

export const KOVA_ARMCHAIR: ProductModel = {
  recolored: "cloth",
  statedHeight: 24,
  layers: () => [
    {
      color: "#c9b8a3",
      finish: "cloth",
      parts: [
        ...onBothSides((side) => [box([7, 22.6, 40], [side * 20, 1.4, 0], { round: 1.1, puff: 0.2 })]),
        box([33, 10, 38], [0, 1.4, 0.8], { round: 0.8 }),
        box([32.8, 8, 33], [0, 11.4, 3.6], { round: 1.7, puff: 0.7 }),
        box([33, 22.6, 7], [0, 1.4, -16.5], { round: 1 }),
        box([32, 19.5, 8.5], [0, 18, -9.4], { round: 3, puff: 1.3, tilt: -0.17 }),
        box([22, 12.5, 6], [0, 19.4, -2.2], { round: 2.6, puff: 1.5, tilt: -0.25 }),
      ],
    },
    { color: "#3a2c22", finish: "wood", parts: atCorners([20, 17], (x, z) => box([2.4, 1.5, 2.4], [x, 0, z])) },
  ],
};

export const FORM_SECTIONAL: ProductModel = {
  recolored: "cloth",
  layers: () => [
    {
      color: "#23283a",
      finish: "cloth",
      parts: onBothSides((side) => [
        box([33.8, 12.9, 34], [side * 17, 1.6, 1], { round: 1, puff: 0.35 }),
        box([11, 21.7, 36.5], [side * 39.5, 1.6, 0], { round: 1 }),
        box([33.8, 21, 10], [side * 17, 6.4, -13.2], { round: 1.2, puff: 0.4 }),
      ]),
    },
    {
      color: "#15161a",
      finish: "painted",
      parts: [5, 39].flatMap((reach) => atCorners([reach, 14], (x, z) => box([2.4, 1.7, 2.4], [x, 0, z]))),
    },
  ],
};

const LIDO_LEGS: [number, number][] = [
  [-51, -27],
  [-51, 3],
  [14, 3],
  [14, -27],
  [51, -27],
  [21, 28],
  [51, 28],
];

export const LIDO_SECTIONAL: ProductModel = {
  recolored: "cloth",
  layers: () => [
    {
      color: "#7d6a64",
      finish: "cloth",
      parts: [
        box([72, 5, 36], [-17.6, 7, -12], { round: 0.8 }),
        box([35, 5, 61], [36, 7, 0], { round: 0.8 }),
        box([68, 6.2, 30], [-15.4, 12, -9], { round: 1.5, puff: 0.5 }),
        box([32, 6.2, 54], [34.2, 12, 3.6], { round: 1.5, puff: 0.5 }),
        ...onBothSides((side) => [box([4, 16.5, 34], [side * 52.2, 7, -13], { round: 1.1 })]),
        box([108, 20, 4], [0, 7, -28.6], { round: 1 }),
        ...[-32.4, 1.6].map((x) => box([33.8, 18, 7], [x, 15.4, -23.6], { round: 2, puff: 0.8, tilt: -0.14 })),
        box([31.8, 18, 7], [34.2, 15.4, -23.6], { round: 2, puff: 0.8, tilt: -0.14 }),
      ],
    },
    { color: "#9c6844", finish: "wood", parts: LIDO_LEGS.map((place) => leg([1.25, 0.65, 7], place)) },
  ],
};

export const CARMINE_SOFA: ProductModel = {
  recolored: "cloth",
  layers: () => [
    {
      color: "#66807c",
      finish: "cloth",
      parts: [
        box([76, 7.5, 34], [0, 5, 0], { round: 1 }),
        box([74, 24, 5], [0, 6, -15.5], { round: 2.2 }),
        ...onBothSides((side) => [
          box([33.6, 6.6, 28], [side * 16.9, 12.4, 4], { round: 2, puff: 0.8 }),
          box([35, 18, 9], [side * 17.6, 17, -11], { round: 4, puff: 1.3, tilt: -0.17 }),
          box([5, 14, 28], [side * 36.2, 6, 1], { round: 1 }),
          roller([28, 3.7], [side * 36.6, 21, 1]),
        ]),
        ...SIDES.flatMap((side) => pleats(side * 36.6)),
      ],
    },
    { color: "#d3ad82", finish: "wood", parts: atCorners([35, 14], (x, z) => leg([1.5, 0.8, 5.2], [x, z])) },
  ],
};

function pleats(x: number): BufferGeometry[] {
  return Array.from({ length: 9 }, (_, index) => {
    const angle = (index / 9) * 2 * Math.PI;
    return rod([2.7, 0.14], [x + Math.cos(angle) * 1.9, 21 + Math.sin(angle) * 1.9, 15], angle);
  });
}
