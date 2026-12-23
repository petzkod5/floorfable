import { Color } from "three";
import type { BufferGeometry } from "three";

import { colorAt } from "../../lib/plan/paint/coats.ts";
import type { Coat, PaintColor } from "../../lib/plan/paint/coats.ts";
import type { BlockSides, Paintwork } from "../../lib/plan/paint/paintwork.ts";
import type { Surface } from "../../lib/plan/paint/surfaces.ts";
import { FOAM } from "./stage-colors.ts";

export type Preview = { surface: Surface; color: PaintColor };

const PREVIEW_STRENGTH = 0.55;
const CORNERS_PER_SIDE = 4;
const TRIANGLES_PER_SIDE = 2;
const SIDES_PER_BLOCK = 6;

export function paintWalls(
  solid: BufferGeometry,
  { surfaces, sides }: Paintwork,
  coats: Coat[],
  preview: Preview | null,
): void {
  const colors = solid.getAttribute("color");
  const paints = new Map(surfaces.map((surface) => [surface, mixPaint(surface, coats, preview)]));
  for (const [index, surface] of sides.flatMap((block) => inBoxOrder(block)).entries()) {
    const paint = surface && paints.get(surface);
    if (!paint) {
      continue;
    }
    const first = index * CORNERS_PER_SIDE;
    for (let corner = first; corner < first + CORNERS_PER_SIDE; corner++) {
      colors.setXYZ(corner, paint.r, paint.g, paint.b);
    }
  }
  if (sides.length > 0) {
    colors.needsUpdate = true;
  }
}

export function surfaceAt({ sides }: Paintwork, triangle: number): Surface | null {
  const side = Math.floor(triangle / TRIANGLES_PER_SIDE);
  const block = sides[Math.floor(side / SIDES_PER_BLOCK)];
  return (block && inBoxOrder(block)[side % SIDES_PER_BLOCK]) ?? null;
}

function mixPaint(surface: Surface, coats: Coat[], preview: Preview | null): Color {
  const color = new Color(colorAt(coats, surface.at) ?? FOAM);
  return preview?.surface === surface ? color.lerp(new Color(preview.color ?? FOAM), PREVIEW_STRENGTH) : color;
}

function inBoxOrder({ start, end, right, left }: BlockSides): (Surface | null)[] {
  return [end, start, null, null, right, left];
}
