import { BoxGeometry } from "three";
import type { BufferGeometry } from "three";

import type { DoorStyle } from "../../../lib/plan/furniture/cabinets.ts";
import { box, finishPart } from "../products/part-shapes.ts";
import type { Triple } from "../products/part-shapes.ts";
import { onBothSides } from "../products/product-model.ts";
import type { Front } from "./fronts.ts";
import { DOOR } from "./surfaces.ts";

export type FrontParts = { upright: BufferGeometry[]; level: BufferGeometry[] };
type Middle = { size: Triple; at: Triple };

const FRAME = 0.057;
const PANEL = 0.011;
const LOWEST_WITH_FRAME = 0.19;
const RAISED = { gap: 0.006, slope: 0.028, below: 0.002 };

export function frontPanels(front: Front, style: DoorStyle, face: number): FrontParts {
  const { x, bottom, width, height } = front;
  const middle = face - DOOR / 2;
  const isDrawer = front.opening.kind === "drawer";
  if (style === "flat" || height < LOWEST_WITH_FRAME) {
    return sorted(isDrawer, [box([width, height, DOOR], [x, bottom, middle])]);
  }
  const inside = { width: width - FRAME * 2, height: height - FRAME * 2, bottom: bottom + FRAME };
  const stiles = onBothSides((side) => [
    box([FRAME, height, DOOR], [x + (side * (width - FRAME)) / 2, bottom, middle]),
  ]);
  const rails = [bottom, bottom + height - FRAME].map((low) => box([inside.width, FRAME, DOOR], [x, low, middle]));
  const panel = box([inside.width, inside.height, PANEL], [x, inside.bottom, face - DOOR + PANEL / 2]);
  const field = raisedField({
    size: [inside.width - RAISED.gap * 2, inside.height - RAISED.gap * 2, DOOR - PANEL - RAISED.below],
    at: [x, inside.bottom + inside.height / 2, face - (DOOR - PANEL + RAISED.below) / 2],
  });
  const filled = sorted(isDrawer, style === "raised" ? [panel, field] : [panel]);
  return { upright: [...stiles, ...filled.upright], level: [...rails, ...filled.level] };
}

function sorted(isLevel: boolean, parts: BufferGeometry[]): FrontParts {
  return isLevel ? { upright: [], level: parts } : { upright: parts, level: [] };
}

function raisedField({ size, at }: Middle): BufferGeometry {
  const [width, height, depth] = size;
  const shape = new BoxGeometry(width, height, depth);
  const corners = shape.getAttribute("position");
  for (let corner = 0; corner < corners.count; corner++) {
    if (corners.getZ(corner) > 0) {
      corners.setX(corner, towardMiddle(corners.getX(corner)));
      corners.setY(corner, towardMiddle(corners.getY(corner)));
    }
  }
  shape.computeVertexNormals();
  return finishPart(shape, at);
}

function towardMiddle(place: number): number {
  return Math.sign(place) * Math.max(0, Math.abs(place) - RAISED.slope);
}
