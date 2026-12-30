import type { ShowerSide, ShownShower } from "./catalog.ts";

export type Stretch = { from: number; to: number };
export type Front = { fixed: Stretch | null; door: Stretch | null; apart: number };
export type Inside = Stretch & { back: number; front: number };

export const TILED_WALL = 0.014;
export const POST = 0.028;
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

export function wayInOf(shower: ShownShower): Stretch {
  const inside = insideOf(shower);
  const [from, to] = [inside.from + POST, inside.to - POST];
  const { fixed } = frontOf(shower);
  if (!fixed) {
    return { from, to };
  }
  return fixed.from - from < to - fixed.to ? { from: fixed.to, to } : { from, to: fixed.from };
}
