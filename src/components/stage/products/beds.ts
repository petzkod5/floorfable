import { box } from "./part-shapes.ts";
import { atCorners, onBothSides } from "./product-model.ts";
import type { ProductModel } from "./product-model.ts";

export const FLOYD_BED: ProductModel = {
  recolored: "wood",
  layers: () => [
    {
      color: "#dcc6a4",
      finish: "wood",
      parts: [box([67, 1.5, 86], [0, 6, 0]), box([67, 23, 1.1], [0, 8.5, -41.5], { tilt: -0.16 })],
    },
    {
      color: "#e9e7e2",
      finish: "painted",
      parts: [-24, 0, 24].flatMap((z) =>
        onBothSides((side) => [
          box([2.6, 7, 0.4], [side * 27, 0, z], { roll: side * 0.45 }),
          box([9, 0.35, 2.6], [side * 24, 5.65, z]),
        ]),
      ),
    },
    {
      color: "#f1efec",
      finish: "cloth",
      parts: [
        box([60, 10, 79], [0, 7.5, 0.5], { round: 2 }),
        ...onBothSides((side) => [
          box([27, 6, 17], [side * 15, 17, -31], { round: 3, puff: 1.2, tilt: 0.75 }),
          box([27, 6, 17], [side * 15, 20.2, -32.6], { round: 3, puff: 1.2, tilt: 0.87 }),
        ]),
      ],
    },
    {
      color: "#b19781",
      finish: "cloth",
      parts: [
        box([61.6, 9.6, 50], [0, 8.4, 16], { round: 2 }),
        box([61.9, 1.8, 11], [0, 17.2, -7], { round: 0.9, puff: 0.3 }),
      ],
    },
  ],
};

const POST_HEIGHT = 84;

export const THOMPSON_BED: ProductModel = {
  recolored: "wood",
  layers: () => [
    {
      color: "#c69c78",
      finish: "wood",
      parts: [
        ...atCorners([32, 42], (x, z) => box([2.6, POST_HEIGHT, 2.6], [x, 0, z], { round: 0.8 })),
        ...onBothSides((side) => [
          box([62, 2.4, 2.4], [0, POST_HEIGHT - 2.4, side * 42]),
          box([2.4, 2.4, 82], [side * 32, POST_HEIGHT - 2.4, 0]),
        ]),
      ],
    },
    {
      color: "#eceae6",
      finish: "cloth",
      parts: [
        ...onBothSides((side) => [box([3, 11, 82], [side * 31.6, 5, 0], { round: 1 })]),
        box([62, 11, 3], [0, 5, 41.6], { round: 1 }),
        box([62, 43, 4], [0, 5, -41], { round: 1.4, puff: 0.3 }),
        box([60, 10, 80], [0, 9.5, 0.5], { round: 2.2 }),
        box([60.8, 3.4, 50], [0, 16.8, 14], { round: 1.5, puff: 0.5 }),
        ...onBothSides((side) => [
          box([27, 6, 17], [side * 15, 19.5, -32], { round: 3, puff: 1.2, tilt: 0.95 }),
          box([27, 6, 17], [side * 15, 21.5, -27.6], { round: 3, puff: 1.2, tilt: 0.95 }),
        ]),
      ],
    },
    {
      color: "#b9b1a6",
      finish: "cloth",
      parts: [
        box([61.4, 1.2, 18], [0, 19.9, 26], { round: 0.6, puff: 0.4, turn: 0.05 }),
        box([20, 5, 12], [0, 20, -23], { round: 2.4, puff: 1.3, tilt: 0.9 }),
      ],
    },
  ],
};
