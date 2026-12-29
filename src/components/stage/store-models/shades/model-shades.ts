import { BufferAttribute, Vector3 } from "three";
import type { BufferGeometry } from "three";

import { findShades } from "./find-shades.ts";
import type { Shade } from "./find-shades.ts";

export const SHADE = "shade";
const known = new WeakMap<BufferGeometry, Shade[]>();

export function withoutShades(shape: BufferGeometry): BufferGeometry {
  const { count } = shape.getAttribute("position");
  return shape.setAttribute(SHADE, new BufferAttribute(new Float32Array(count), 1));
}

export function shadesOf(shape: BufferGeometry): Shade[] {
  const shades = known.get(shape) ?? markShades(shape);
  known.set(shape, shades);
  return shades;
}

function markShades(shape: BufferGeometry): Shade[] {
  const { shades, isInShade } = findShades(shape);
  const position = shape.getAttribute("position");
  const marks = shape.getAttribute(SHADE);
  const place = new Vector3();
  for (let corner = 0; corner < position.count; corner++) {
    marks.setX(corner, isInShade(place.fromBufferAttribute(position, corner)) ? 1 : 0);
  }
  marks.needsUpdate = true;
  return shades;
}
