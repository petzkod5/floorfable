import { ShapeGeometry } from "three";
import type { BufferGeometry, Shape } from "three";

import { EARTH_LIGHTING_ROOMS } from "./ground-material.ts";
import type { Triple } from "./indoor-light/chart.ts";
import { allTriangles, patchOver, setPatches } from "./indoor-light/patches.ts";

const UPWARDS: Triple = [0, 0, 1];
const LIT_AROUND_HOME = 8;
const BETWEEN_POINTS = 1.5;

export function groundShape(shapes: Shape[], size: number): BufferGeometry {
  const flat = new ShapeGeometry(shapes);
  const patch = patchOver(UPWARDS, allTriangles(flat));
  const reach = size / 2 + LIT_AROUND_HOME;
  return setPatches(flat, [{ ...patch, reach, spacing: BETWEEN_POINTS, isSolid: false, paint: EARTH_LIGHTING_ROOMS }]);
}
