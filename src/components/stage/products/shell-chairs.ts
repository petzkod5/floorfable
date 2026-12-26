import type { BufferGeometry } from "three";

import { strut } from "./drawn-shapes.ts";
import { box, leg } from "./part-shapes.ts";
import { atCorners, onBothSides } from "./product-model.ts";
import type { ProductModel } from "./product-model.ts";
import { shell } from "./shell.ts";
import type { Station } from "./shell.ts";

const VESPER: Station[] = [
  { z: 14, y: 13.2, half: 12, curl: -1.2 },
  { z: 10, y: 15.2, half: 14.2, curl: -0.6 },
  { z: 2, y: 13.8, half: 13.6, curl: 1.4 },
  { z: -5, y: 13, half: 10.8, curl: 2.6 },
  { z: -9, y: 16, half: 10.4, curl: 2.8 },
  { z: -11.4, y: 22, half: 12.4, curl: 1.8 },
  { z: -13.8, y: 29, half: 11, curl: 0.8 },
];

export const VESPER_CHAIR: ProductModel = {
  recolored: "cloth",
  layers: () => [
    { color: "#5f7048", finish: "cloth", parts: [shell(VESPER, { lift: 0.9, thick: 1.9, trim: 0.7 })] },
    { color: "#6d472f", finish: "wood", parts: [shell(VESPER, { lift: -0.35, thick: 0.7 })] },
    {
      color: "#1d1d1e",
      finish: "painted",
      parts: [
        ...atCorners([1, 1], (side, end) =>
          strut([side * 9, end > 0 ? 13.4 : 18, end * 8 - 1.5], [side * 14.2, 0, end * 14], 0.42),
        ),
        ...onBothSides((side) => [strut([side * 10.9, 8.6, 9.2], [-side * 11.6, 8.6, -11.4], 0.36)]),
      ],
    },
  ],
};

const AIRMAIL: Station[] = [
  { z: 19, y: 13, half: 9.5, curl: 0.2 },
  { z: 16, y: 13.4, half: 12, curl: 0.6 },
  { z: 6, y: 11.6, half: 13.4, curl: 2.4 },
  { z: -5, y: 10.6, half: 13.2, curl: 5.4 },
  { z: -11, y: 14, half: 12.8, curl: 7 },
  { z: -14.6, y: 21, half: 12, curl: 5.6 },
  { z: -17.4, y: 28, half: 9.6, curl: 3.4 },
  { z: -19, y: 32.4, half: 5.4, curl: 1.2 },
];
const AIRMAIL_SEAT: Station[] = [
  { z: 18.6, y: 14.4, half: 8, curl: 0 },
  { z: 14, y: 15, half: 11, curl: 0.2 },
  { z: 4, y: 14, half: 11.4, curl: 0.4 },
  { z: -6, y: 13.4, half: 8.6, curl: 0.6 },
];
const AIRMAIL_BACK: Station[] = [
  { z: -7.4, y: 15, half: 8.6, curl: 1.4 },
  { z: -10.8, y: 19, half: 9, curl: 2 },
  { z: -13.6, y: 25, half: 7.4, curl: 1.6 },
  { z: -15.2, y: 29, half: 4, curl: 0.6 },
];

export const AIRMAIL_CHAIR: ProductModel = {
  recolored: "cloth",
  layers: () => [
    {
      color: "#c9ccc6",
      finish: "cloth",
      parts: [
        shell(AIRMAIL, { lift: 0, thick: 3 }),
        shell(AIRMAIL_SEAT, { lift: 0.4, thick: 3.4 }),
        shell(AIRMAIL_BACK, { lift: 0.4, thick: 2 }),
      ],
    },
    { color: "#5a3524", finish: "wood", parts: [0, 1, 2, 3].map((quarter) => airmailFoot(quarter)) },
    { color: "#1d1d1e", finish: "painted", parts: [leg([1.4, 1.4, 11], [0, 0])] },
  ],
};

function airmailFoot(quarter: number): BufferGeometry {
  return box([2, 1.6, 12.6], [0, 1.2, 6.2], { round: 0.5, tilt: 0.16 }).rotateY((quarter + 0.5) * (Math.PI / 2));
}
