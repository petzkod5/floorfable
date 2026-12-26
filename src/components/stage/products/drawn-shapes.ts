import { CatmullRomCurve3, ExtrudeGeometry, LineCurve3, Shape, TubeGeometry, Vector2, Vector3 } from "three";
import type { BufferGeometry } from "three";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";

import { CREASE, creasedLoft } from "./loft.ts";
import { finishPart } from "./part-shapes.ts";
import type { Triple } from "./part-shapes.ts";

export type Flat = [number, number];
type Slab = { from: number; to: number; round: number };
type Strip = { x: number; width: number; thick: number };

const EDGE_STEPS = 4;
const TUBE_SIDES = 8;
const STEPS_PER_POINT = 4;

export function slab(outline: Flat[], { from, to, round }: Slab): BufferGeometry {
  const shape = new Shape(outline.map(([x, z]) => new Vector2(x, -z)));
  const solid = new ExtrudeGeometry(shape, {
    depth: to - from - 2 * round,
    bevelThickness: round,
    bevelSize: round,
    bevelOffset: -round,
    bevelSegments: EDGE_STEPS,
  });
  solid.rotateX(-Math.PI / 2).translate(0, from + round, 0);
  return finishPart(toCreasedNormals(solid, CREASE));
}

export function tube(points: Triple[], radius: number): BufferGeometry {
  return finishPart(new TubeGeometry(curveOf(points), points.length * STEPS_PER_POINT, radius, TUBE_SIDES));
}

export function strut(from: Triple, to: Triple, radius: number): BufferGeometry {
  return finishPart(new TubeGeometry(new LineCurve3(new Vector3(...from), new Vector3(...to)), 1, radius, TUBE_SIDES));
}

export function bentStrip(points: Flat[], { x, width, thick }: Strip): BufferGeometry {
  const path = curveOf(points.map(([z, y]) => [0, y, z]));
  const steps = points.length * STEPS_PER_POINT;
  const slices = Array.from({ length: steps + 1 }, (_, step): Triple[] => {
    const { y, z } = path.getPointAt(step / steps);
    const along = path.getTangentAt(step / steps);
    const [up, forward] = [(along.z * thick) / 2, (-along.y * thick) / 2];
    return [
      [x - width / 2, y + up, z + forward],
      [x + width / 2, y + up, z + forward],
      [x + width / 2, y - up, z - forward],
      [x - width / 2, y - up, z - forward],
    ];
  });
  return creasedLoft(slices);
}

export function curveOf(points: Triple[], isLoop = false): CatmullRomCurve3 {
  return new CatmullRomCurve3(
    points.map((point) => new Vector3(...point)),
    isLoop,
    "centripetal",
  );
}
