import { slab } from "./drawn-shapes.ts";
import type { Flat } from "./drawn-shapes.ts";
import { box } from "./part-shapes.ts";
import type { ProductModel } from "./product-model.ts";

export const MULBERRY_STOOL: ProductModel = {
  recolored: "cloth",
  layers: () => [
    { color: "#b09a7c", finish: "cloth", parts: [box([16.5, 5, 16.5], [0, 12, 0], { round: 1.3, puff: 0.3 })] },
    {
      color: "#cdb08a",
      finish: "wood",
      parts: [box([10.6, 11.2, 10.6], [0, 0, 0]), box([15, 0.9, 15], [0, 11.2, 0])],
    },
  ],
};

const HEXAGON: Flat[] = [
  [0, -19],
  [16, -9.5],
  [16, 9.5],
  [0, 19],
  [-16, 9.5],
  [-16, -9.5],
];
const PLINTH = HEXAGON.map(([x, z]): Flat => [x * 0.92, z * 0.92]);

export const TRIVENA_OTTOMAN: ProductModel = {
  recolored: "cloth",
  layers: () => [
    { color: "#c7b19e", finish: "cloth", parts: [slab(HEXAGON, { from: 0.7, to: 14.5, round: 0.9 })] },
    { color: "#2a2725", finish: "painted", parts: [slab(PLINTH, { from: 0, to: 1.2, round: 0.5 })] },
  ],
};
