import { CylinderGeometry } from "three";
import type { BufferGeometry } from "three";

import { finishPart } from "../products/part-shapes.ts";
import { onBothSides } from "../products/product-model.ts";

export type Handle = { x: number; y: number; length: number; isLevel: boolean };

const HANDLE = { radius: 0.011, reach: 0.05, postsIn: 0.035, sides: 10 };
const KNOB = { front: 0.018, back: 0.021, reach: 0.026, sides: 14 };
const TOWARD_YOU = Math.PI / 2;

export function handleBar({ x, y, length, isLevel }: Handle, face: number): BufferGeometry[] {
  const { radius, reach, postsIn, sides } = HANDLE;
  const out = length / 2 - postsIn;
  const posts = onBothSides((side) => {
    const [across, up] = isLevel ? [side * out, 0] : [0, side * out];
    const post = new CylinderGeometry(radius * 0.8, radius * 0.8, reach, 6);
    return [finishPart(post, [x + across, y + up, face + reach / 2], { tilt: TOWARD_YOU })];
  });
  const bar = new CylinderGeometry(radius, radius, length, sides);
  return [finishPart(bar, [x, y, face + reach], { roll: isLevel ? Math.PI / 2 : 0 }), ...posts];
}

export function knob(x: number, y: number, face: number): BufferGeometry {
  const { front, back, reach, sides } = KNOB;
  return finishPart(new CylinderGeometry(front, back, reach, sides), [x, y, face + reach / 2], { tilt: TOWARD_YOU });
}
