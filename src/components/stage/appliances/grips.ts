import { CapsuleGeometry, CylinderGeometry } from "three";
import type { BufferGeometry } from "three";

import { finishPart } from "../products/part-shapes.ts";
import { onBothSides } from "../products/product-model.ts";

export type Handle = { x: number; y: number; length: number; isLevel: boolean };

const HANDLE = { radius: 0.011, reach: 0.05, postsIn: 0.04, sides: 12, capSteps: 2 };
const POST = { radius: 0.008, foot: 0.0125, sides: 10 };
export const HANDLE_REACH = HANDLE.reach + HANDLE.radius;
const TOWARD_YOU = Math.PI / 2;

export function handleBar({ x, y, length, isLevel }: Handle, face: number): BufferGeometry[] {
  const { radius, reach, postsIn, sides, capSteps } = HANDLE;
  const out = length / 2 - postsIn;
  const posts = onBothSides((side) => {
    const [across, up] = isLevel ? [side * out, 0] : [0, side * out];
    const post = new CylinderGeometry(POST.radius, POST.foot, reach, POST.sides, 1, true);
    return [finishPart(post, [x + across, y + up, face + reach / 2], { tilt: TOWARD_YOU })];
  });
  const bar = new CapsuleGeometry(radius, length - radius * 2, capSteps, sides);
  return [finishPart(bar, [x, y, face + reach], { roll: isLevel ? Math.PI / 2 : 0 }), ...posts];
}
