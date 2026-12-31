import type { BufferGeometry } from "three";

import { box } from "../products/part-shapes.ts";
import type { Triple } from "../products/part-shapes.ts";
import type { Layer } from "../products/product-model.ts";
import { clockLayer, mark } from "./clock.ts";
import { GLASS, PRINT } from "./surfaces.ts";

type Keys = { columns: number; rows: number; apart: [number, number]; size: [number, number] };

const PLATE = 0.003;
const ABOVE_GLASS = 0.001;
const CLOCK = { share: 0.4, tallest: 0.024 };
const KEY = { size: 0.007, apart: 0.018, rowsApart: 0.02, mostColumns: 5 };

export function displayPanel([x, y, z]: Triple, [width, height]: [number, number]): Layer[] {
  const front = z + PLATE + ABOVE_GLASS;
  const clock = Math.min(height * CLOCK.share, CLOCK.tallest);
  const beside = (width / 2 + clock * 2) / 2;
  const room = Math.floor((width / 2 - clock * 2) / KEY.apart) - 1;
  const columns = Math.min(Math.max(1, room), KEY.mostColumns);
  const keys: Keys = { columns, rows: 2, apart: [KEY.apart, KEY.rowsApart], size: [KEY.size, KEY.size / 3] };
  return [
    { ...GLASS, parts: [box([width, height, PLATE], [x, y - height / 2, z + PLATE / 2])] },
    clockLayer([x, y, front], clock),
    { ...PRINT, parts: [-beside, beside].flatMap((across) => keyMarks([x + across, y, front], keys)) },
  ];
}

export function keyMarks([x, y, z]: Triple, { columns, rows, apart, size }: Keys): BufferGeometry[] {
  return Array.from({ length: columns * rows }, (_, index) => {
    const column = (index % columns) - (columns - 1) / 2;
    const row = Math.floor(index / columns) - (rows - 1) / 2;
    return mark([x + column * apart[0], y - row * apart[1], z], size);
  });
}
