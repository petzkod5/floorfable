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

const BOX_ORDER: BlockSide[] = ["end", "start", "top", "bottom", "right", "left"];
const CORNERS_PER_SIDE = 4;
const TRIANGLES_PER_SIDE = 2;
const EDGE_STRENGTH = 0.9;

export type Trimmed = Pick<Paintwork, "sides"> & { cutEdge?: string };

export function paintWalls(
  solid: BufferGeometry,
  { sides, cutEdge = CUT_EDGE }: Trimmed,
  coats: Coat[],
  preview: Preview | null,
): void {
  if (sides.length === 0) {
    return;
  }
  const colors = solid.getAttribute("color");
  const paints = sides.flatMap((block) =>
    BOX_ORDER.map((side) => {
      const target = block[side];
      if (target) {
        return mixPaint(target.at, coats, preview);
      }
      return side === "top" ? edgeOf(block, cutEdge, preview) : new Color(FOAM);
    }),
  );
  for (const [index, { r: red, g: green, b: blue }] of paints.entries()) {
    const first = index * CORNERS_PER_SIDE;
    for (let corner = first; corner < first + CORNERS_PER_SIDE; corner++) {
      colors.setXYZ(corner, red, green, blue);
    }
  }
  colors.needsUpdate = true;
}

export function targetAt({ sides }: Paintwork, triangle: number, point: Spot): PaintTarget | null {
  const index = Math.floor(triangle / TRIANGLES_PER_SIDE);
  const block = sides[Math.floor(index / BOX_ORDER.length)];
  const side = BOX_ORDER[index % BOX_ORDER.length];
  if (!block || !side) {
    return null;
  }
  return side === "top" ? (block.top ?? sideBelow(block, point)) : block[side];
}

function sideBelow({ wall, right, left }: BlockSides, point: Spot): PaintTarget | null {
  const isOnRight = heightOver(point, wall, 1) > -wall.thickness / 2;
  return isOnRight ? (right ?? left) : (left ?? right);
}

function edgeOf({ right, left }: BlockSides, cutEdge: string, preview: Preview | null): Color {
  const edge = new Color(cutEdge);
  const isPreviewed = (target: PaintTarget | null): boolean =>
    target !== null && preview !== null && isSameSpot(target.at, preview.at);
  return isPreviewed(right) || isPreviewed(left) ? edge.lerp(new Color(preview?.color ?? FOAM), EDGE_STRENGTH) : edge;
}
