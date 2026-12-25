import { Box3, Color, Vector3 } from "three";
import type { BufferGeometry } from "three";
import { uniform } from "three/tsl";

import { FINISH_NAMES } from "../../lib/finishes.ts";

export type Lamp = { at: Vector3; radius: number; strength: number };

export const LAMPSHADE = FINISH_NAMES.indexOf("lampshade");
export const SHADE_COLOR = new Color(3, 2.1, 1.1);
export const LAMP_COLOR = new Color(1, 0.75, 0.48);
export const lampLight = uniform(0);

const STRENGTH_PER_METER = 3.8;
const known = new WeakMap<BufferGeometry, Lamp[]>();

export function lampsOf(shape: BufferGeometry): Lamp[] {
  return known.get(shape) ?? [];
}

export function findLamps(shape: BufferGeometry, pieces: { corners: number }[]): void {
  let start = 0;
  const lamps = pieces.flatMap(({ corners }) => {
    const first = start;
    start += corners;
    return lampIn(shape, first, start);
  });
  known.set(shape, lamps);
}

function lampIn(shape: BufferGeometry, first: number, end: number): Lamp[] {
  const position = shape.getAttribute("position");
  const finish = shape.getAttribute("finish");
  const shade = new Box3();
  for (let corner = first; corner < end; corner++) {
    if (finish.getX(corner) === LAMPSHADE) {
      shade.expandByPoint(new Vector3().fromBufferAttribute(position, corner));
    }
  }
  if (shade.isEmpty()) {
    return [];
  }
  const size = shade.getSize(new Vector3());
  return [{ at: shade.getCenter(new Vector3()), radius: size.length() / 2, strength: size.y * STRENGTH_PER_METER }];
}
