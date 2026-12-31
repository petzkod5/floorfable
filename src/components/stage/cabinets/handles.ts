import { CylinderGeometry } from "three";
import type { BufferGeometry } from "three";

import type { HandleStyle } from "../../../lib/plan/furniture/cabinets.ts";
import { finishPart, rod } from "../products/part-shapes.ts";
import { onBothSides } from "../products/product-model.ts";
import type { Front } from "./fronts.ts";

type Spot = { x: number; y: number };

const BAR = { length: 0.16, onWideDrawer: 0.32, radius: 0.005, reach: 0.032, postsIn: 0.016 };
const KNOB = { front: 0.015, back: 0.008, reach: 0.026, sides: 12 };
const WIDE_DRAWER = 0.6;
const FROM_SIDE = 0.0285;
const FROM_END = 0.05;

export function handleOn(front: Front, style: HandleStyle, face: number): BufferGeometry[] {
  if (style === "none") {
    return [];
  }
  return style === "bar" ? bar(front, face) : [knob(front, face)];
}

function bar(front: Front, face: number): BufferGeometry[] {
  const isLevel = front.opening.kind === "drawer";
  const length = isLevel && front.width > WIDE_DRAWER ? BAR.onWideDrawer : BAR.length;
  const { x, y } = spotOn(front, length / 2);
  const out = length / 2 - BAR.postsIn;
  const posts = onBothSides((side) => {
    const [across, up] = isLevel ? [side * out, 0] : [0, side * out];
    const post = new CylinderGeometry(BAR.radius, BAR.radius, BAR.reach, 6);
    return [finishPart(post, [x + across, y + up, face + BAR.reach / 2], { tilt: Math.PI / 2 })];
  });
  return [rod([length, BAR.radius], [x, y, face + BAR.reach], isLevel ? 0 : Math.PI / 2), ...posts];
}

function knob(front: Front, face: number): BufferGeometry {
  const { x, y } = spotOn(front, 0);
  const shape = new CylinderGeometry(KNOB.front, KNOB.back, KNOB.reach, KNOB.sides);
  return finishPart(shape, [x, y, face + KNOB.reach / 2], { tilt: Math.PI / 2 });
}

function spotOn({ x, bottom, width, height, opening }: Front, reach: number): Spot {
  if (opening.kind === "drawer") {
    return { x, y: bottom + height / 2 };
  }
  const side = opening.hinge === "left" ? 1 : -1;
  const fromEnd = FROM_END + reach;
  return {
    x: x + side * (width / 2 - FROM_SIDE),
    y: opening.handleAt === "top" ? bottom + height - fromEnd : bottom + fromEnd,
  };
}
