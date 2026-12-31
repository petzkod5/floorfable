import { BufferAttribute, BufferGeometry } from "three";

import type { Spot } from "../../../lib/plan/geometry.ts";

const FACES_UP = 0.9;

export type Ring = { outline: Spot[]; height: number };

export function withoutTop(shape: BufferGeometry): BufferGeometry {
  const normal = shape.getAttribute("normal");
  const corners = Array.from({ length: normal.count }, (_, corner) => corner);
  return shape.setIndex(corners.filter((corner) => normal.getY(corner) < FACES_UP)).toNonIndexed();
}

export function hollowShape(rings: Ring[]): BufferGeometry {
  const [around = 0] = rings.map(({ outline }) => outline.length);
  const places = rings.flatMap(({ outline, height }) => outline.flatMap(({ x, z }) => [x, height, z]));
  const corners = Array.from({ length: (rings.length - 1) * around }, (_, above) => {
    const next = above - (above % around) + ((above + 1) % around);
    return [above, above + around, next, next, above + around, next + around];
  });
  const shape = new BufferGeometry()
    .setAttribute("position", new BufferAttribute(new Float32Array(places), 3))
    .setIndex(corners.flat());
  shape.computeVertexNormals();
  return shape.toNonIndexed();
}
