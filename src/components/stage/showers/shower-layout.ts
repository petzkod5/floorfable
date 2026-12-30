import type { ShowerSide, ShownShower } from "../../../lib/plan/furniture/catalog.ts";
import type { Triple } from "../products/part-shapes.ts";

export type Stretch = { from: number; to: number };
export type Front = { fixed: Stretch | null; door: Stretch | null; apart: number };
export type Inside = Stretch & { back: number; front: number };
export type Block = { size: Triple; at: Triple };

export const TRAY_TOP = 0.07;
export const TRAY_FLOOR = 0.035;
export const TILED_WALL = 0.014;
export const POST = 0.028;
export const RAIL = { bottom: 0.018, top: 0.03 };
export const GLASS = 0.01;
const FRONT_IN = 0.03;
const LEAF = 0.71;
const NARROWEST_PANEL = 0.2;
const WIDEST_SCREEN = 0.92;
const SLIDING_OVERLAP = 0.03;
const SLIDING_APART = 0.012;
const BETWEEN_PANES = 0.004;

export function gapBehind({ walledSides = [] }: ShownShower, side: ShowerSide): number | null {
  return walledSides.find((walled) => walled.side === side)?.gap ?? null;
}

export function insideOf(shower: ShownShower): Inside {
  const { width, depth } = shower;
  const wallOn = (side: ShowerSide): number => (gapBehind(shower, side) === null ? 0 : TILED_WALL);
  return {
    from: wallOn("left") - width / 2,
    to: width / 2 - wallOn("right"),
    back: wallOn("back") - depth / 2,
    front: depth / 2 - FRONT_IN,
  };
}

export function frontOf(shower: ShownShower): Front {
  const inside = insideOf(shower);
  const [from, to] = [inside.from + POST, inside.to - POST];
  const span = to - from;
  const isLeft = shower.fixedSide === "left";
  const near = (width: number, isOnLeft: boolean): Stretch =>
    isOnLeft ? { from, to: from + width } : { from: to - width, to };
  if (shower.entrance === "open") {
    return { fixed: near(Math.min(span / 2, WIDEST_SCREEN), isLeft), door: null, apart: 0 };
  }
  if (shower.entrance === "sliding") {
    const width = span / 2 + SLIDING_OVERLAP;
    return { fixed: near(width, isLeft), door: near(width, !isLeft), apart: SLIDING_APART };
  }
  const hasPanel = span - LEAF > NARROWEST_PANEL;
  return {
    fixed: hasPanel ? near(span - LEAF - BETWEEN_PANES, !isLeft) : null,
    door: near(hasPanel ? LEAF : span, isLeft),
    apart: 0,
  };
}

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
