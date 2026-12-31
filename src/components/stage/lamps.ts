import { Box3, Color, Vector3 } from "three";
import type { BufferGeometry } from "three";
import { uniform } from "three/tsl";

import { FINISH_NAMES } from "../../lib/finishes.ts";

export type Lamp = { at: Vector3; radius: number; strength: number };

export const LAMPSHADE = FINISH_NAMES.indexOf("lampshade");
export const SHADE_COLOR = new Color(3, 2.1, 1.1);
export const LAMP_COLOR = new Color(1, 0.75, 0.48);
export const EVEN_LAMP_COLOR = new Color(0.87, 0.63, 0.35);
export const lampLight = uniform(0);
export const evenLamps = uniform(new Color(0, 0, 0));

const LARGEST_IN_PRODUCT = 0.25;
export const STRENGTH_PER_METER = 3.8;
const known = new WeakMap<BufferGeometry, Lamp[]>();
const usual = new WeakMap<BufferGeometry, Lamp[][]>();

export function lampsOf(shape: BufferGeometry): Lamp[] {
  return known.get(shape) ?? [];
}

export function setLamps(shape: BufferGeometry, lamps: Lamp[]): void {
  known.set(shape, lamps);
}

export function findLamps(shape: BufferGeometry, pieces: { corners: number; blocksLight: boolean }[]): void {
  let start = 0;
  const lamps = pieces.map(({ corners, blocksLight }) => {
    const first = start;
    start += corners;
    const found = lampIn(shape, first, start);
    return blocksLight ? found : found.map((lamp) => ({ ...lamp, radius: radiusInProduct(lamp.radius) }));
  });
  usual.set(shape, lamps);
  setLamps(shape, lamps.flat());
}

export function replaceLamps(shape: BufferGeometry, own: (Lamp[] | null)[]): void {
  const lamps = usual.get(shape) ?? [];
  setLamps(
    shape,
    lamps.flatMap((found, index) => own[index] ?? found),
  );
}

export function radiusInProduct(radius: number): number {
  return Math.min(radius, LARGEST_IN_PRODUCT);
}

function lampIn(shape: BufferGeometry, first: number, end: number): Lamp[] {
  const shade = shadeIn(shape, first, end);
  if (shade.isEmpty()) {
    return [];
  }
  const size = shade.getSize(new Vector3());
  return [{ at: shade.getCenter(new Vector3()), radius: size.length() / 2, strength: size.y * STRENGTH_PER_METER }];
}

function shadeIn(shape: BufferGeometry, first: number, end: number): Box3 {
  const position = shape.getAttribute("position");
  const finish = shape.getAttribute("finish");
  const shade = new Box3();
  for (let corner = first; corner < end; corner++) {
    if (finish.getX(corner) === LAMPSHADE) {
      shade.expandByPoint(new Vector3().fromBufferAttribute(position, corner));
    }
  }
  return shade;
}
