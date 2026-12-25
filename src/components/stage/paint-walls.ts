import { Color } from "three";
import type { BufferGeometry } from "three";

import type { Spot } from "../../lib/plan/geometry.ts";
import { isSameSpot } from "../../lib/plan/paint/coats.ts";
import type { Coat, PaintTarget } from "../../lib/plan/paint/coats.ts";
import type { BlockSide, BlockSides, Paintwork } from "../../lib/plan/paint/paintwork.ts";
import { heightOver } from "../../lib/plan/paint/stretches.ts";
import { mixPaint } from "./edit/preview.ts";
import type { Preview } from "./edit/preview.ts";
import { CUT_EDGE, FOAM } from "./stage-colors.ts";

type SideAt = {
  index: number;
  block: BlockSides | undefined;
  side: BlockSide | undefined;
  target: PaintTarget | null;
};

const BOX_ORDER: BlockSide[] = ["end", "start", "top", "bottom", "right", "left"];
const CORNERS_PER_SIDE = 4;
const TRIANGLES_PER_SIDE = 2;
const EDGE_STRENGTH = 0.9;

export function paintWalls(solid: BufferGeometry, { sides }: Paintwork, coats: Coat[], preview: Preview | null): void {
  if (sides.length === 0) {
    return;
  }
  const colors = solid.getAttribute("color");
  const paints = sides.flatMap((block) => BOX_ORDER.map((side) => colorOf(block, side, coats, preview)));
  for (const [index, { r: red, g: green, b: blue }] of paints.entries()) {
    const first = index * CORNERS_PER_SIDE;
    for (let corner = first; corner < first + CORNERS_PER_SIDE; corner++) {
      colors.setXYZ(corner, red, green, blue);
    }
  }
  colors.needsUpdate = true;
}

export function targetAt(paintwork: Paintwork, triangle: number, point: Spot): PaintTarget | null {
  const { target, block, side } = sideAt(paintwork, triangle);
  return side === "top" && block ? (target ?? sideBelow(block, point)) : target;
}

export function sideAt({ sides }: Paintwork, triangle: number): SideAt {
  const index = Math.floor(triangle / TRIANGLES_PER_SIDE);
  const block = sides[Math.floor(index / BOX_ORDER.length)];
  const side = BOX_ORDER[index % BOX_ORDER.length];
  return { index, block, side, target: (block && side && block[side]) ?? null };
}

function sideBelow({ wall, right, left }: BlockSides, point: Spot): PaintTarget | null {
  const isOnRight = heightOver(point, wall, 1) > -wall.thickness / 2;
  return isOnRight ? (right ?? left) : (left ?? right);
}

function colorOf(block: BlockSides, side: BlockSide, coats: Coat[], preview: Preview | null): Color {
  const target = block[side];
  if (target) {
    return mixPaint(target.at, coats, preview);
  }
  return side === "top" ? edgeOf(block, preview) : new Color(FOAM);
}

function edgeOf({ right, left }: BlockSides, preview: Preview | null): Color {
  const edge = new Color(CUT_EDGE);
  const isPreviewed = (target: PaintTarget | null): boolean =>
    target !== null && preview !== null && isSameSpot(target.at, preview.at);
  return isPreviewed(right) || isPreviewed(left) ? edge.lerp(new Color(preview?.color ?? FOAM), EDGE_STRENGTH) : edge;
}
