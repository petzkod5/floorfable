import type { ShownShower } from "../../../lib/plan/furniture/catalog.ts";
import { frontOf, gapBehind, insideOf, POST } from "../../../lib/plan/furniture/shower-layout.ts";
import type { Stretch } from "../../../lib/plan/furniture/shower-layout.ts";
import type { Triple } from "../products/part-shapes.ts";

export type Block = { size: Triple; at: Triple };

export const TRAY_TOP = 0.07;
export const TRAY_FLOOR = 0.035;
export const RAIL = { bottom: 0.018, top: 0.03 };
export const GLASS = 0.01;

export function panesOf(shower: ShownShower): Block[] {
  const { width, height, depth } = shower;
  const inside = insideOf(shower);
  const { fixed, door, apart } = frontOf(shower);
  const bottom = TRAY_TOP + RAIL.bottom;
  const tall = height - RAIL.top - bottom;
  const back = inside.back + POST;
  const reach = inside.front - POST / 2 - back;
  const inFront = (stretch: Stretch, z: number): Block => ({
    size: [stretch.to - stretch.from, tall, GLASS],
    at: [(stretch.from + stretch.to) / 2, bottom, z],
  });
  const atSide = (x: number): Block => ({ size: [GLASS, tall, reach], at: [x, bottom, back + reach / 2] });
  return [
    ...(fixed ? [inFront(fixed, inside.front - apart)] : []),
    ...(door ? [inFront(door, inside.front + apart)] : []),
    ...(gapBehind(shower, "left") === null ? [atSide((POST - width) / 2)] : []),
    ...(gapBehind(shower, "right") === null ? [atSide((width - POST) / 2)] : []),
    ...(gapBehind(shower, "back") === null
      ? [inFront({ from: inside.from + POST, to: inside.to - POST }, (POST - depth) / 2)]
      : []),
  ];
}
