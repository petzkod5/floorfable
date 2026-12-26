import { box, rod } from "./part-shapes.ts";
import { atCorners, onBothSides, SIDES } from "./product-model.ts";
import type { ProductModel } from "./product-model.ts";

export const LIFT_OFF_TABLE: ProductModel = {
  recolored: "wood",
  layers: () => [
    { color: "#dfcdb2", finish: "wood", parts: [box([67, 1.2, 18], [0, 13.8, 0])] },
    {
      color: "#1d1d1f",
      finish: "painted",
      parts: [-19, 19].flatMap((x) => [
        box([0.4, 13.7, 17], [x, 0, 0]),
        box([11, 13.7, 0.4], [x, 0, 3]),
        ...onBothSides((side) => [
          box([8, 1.7, 0.3], [x, 13.5, side * 9.1]),
          box([8, 0.22, 1.5], [x, 14.95, side * 8.4]),
        ]),
      ]),
    },
  ],
};

export const RELAY_TABLE: ProductModel = {
  recolored: "painted",
  layers: () => [
    {
      color: "#d8d5cf",
      finish: "painted",
      parts: [
        ...Array.from({ length: 9 }, (_, index) => box([46.6, 0.7, 2.25], [0, 14, -10 + index * 2.5])),
        ...onBothSides((side) => [
          box([48, 2.6, 0.8], [0, 13.4, side * 11.7]),
          box([0.8, 2.6, 22.6], [side * 23.6, 13.4, 0]),
        ]),
        ...atCorners([21.6, 9.8], (x, z) => box([1.9, 13.6, 1.9], [x, 0, z])),
      ],
    },
  ],
};

const SHELF_HEIGHTS = [7, 22.5, 38, 53.5, 69];
const BAYS = [-30.7, 0, 30.7];

export const TITLE_SHELVES: ProductModel = {
  recolored: "wood",
  layers: () => [
    {
      color: "#c98f56",
      finish: "wood",
      parts: [
        ...[15.4, 46].flatMap((reach) => atCorners([reach, 5.6], (x, z) => box([2.4, 78, 1.3], [x, 0, z]))),
        ...SHELF_HEIGHTS.flatMap((y) => BAYS.map((x) => box([29, 1.1, 12.4], [x, y, 0]))),
      ],
    },
    {
      color: "#1c1c1c",
      finish: "painted",
      parts: [
        ...SHELF_HEIGHTS.map((y) => rod([94, 0.35], [0, y - 0.5, -5.6])),
        ...[4, 75].flatMap((y) => SIDES.map((side) => rod([94, 0.4], [0, y, side * 5.6]))),
      ],
    },
  ],
};
