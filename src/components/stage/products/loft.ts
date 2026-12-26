import { BufferGeometry, Float32BufferAttribute } from "three";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";

import { finishPart } from "./part-shapes.ts";
import type { Triple } from "./part-shapes.ts";

export const CREASE = 0.75;

export function creasedLoft(slices: Triple[][]): BufferGeometry {
  return finishPart(toCreasedNormals(loft(slices), CREASE));
}

export function loft(slices: Triple[][]): BufferGeometry {
  const walls = slices.slice(1).flatMap((slice, index) => join(slices[index] ?? slice, slice));
  const ends = [cap(slices.at(0) ?? []).toReversed(), cap(slices.at(-1) ?? [])].flat();
  const shape = new BufferGeometry();
  shape.setAttribute("position", new Float32BufferAttribute([...walls, ...ends].flat(), 3));
  return shape;
}

function join(one: Triple[], other: Triple[]): Triple[] {
  return one.flatMap((corner, index) => {
    const next = (index + 1) % one.length;
    const [beside, above, across] = [other[index], one[next], other[next]];
    return beside && above && across ? [corner, beside, above, beside, across, above] : [];
  });
}

function cap(slice: Triple[]): Triple[] {
  const middle = averageOf(slice);
  return slice.flatMap((corner, index) => [corner, middle, slice[(index + 1) % slice.length] ?? corner]);
}

function averageOf(points: Triple[]): Triple {
  const sum: Triple = [0, 0, 0];
  for (const [x, y, z] of points) {
    sum[0] += x / points.length;
    sum[1] += y / points.length;
    sum[2] += z / points.length;
  }
  return sum;
}
