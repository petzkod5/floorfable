import { BufferAttribute, BufferGeometry, Color, LatheGeometry, Vector2, Vector3 } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

import type { CeilingLamp } from "../../lib/house/ceiling-lamps.ts";
import { WALL_HEIGHT } from "../../lib/plan/walls.ts";
import { shadeEachFace } from "./furniture-models.ts";
import type { Triple } from "./indoor-light/chart.ts";
import { allTriangles, patchOver, setPatches } from "./indoor-light/patches.ts";
import { LAMPSHADE, setLamps } from "./lamps.ts";

const HEIGHT = 0.1;
const ROUNDED = 0.02;
const SIDES = 32;
const LINEN = new Color("#faf6ee");
const DOWNWARDS: Triple = [0, -1, 0];

export function ceilingLampShape(lamps: CeilingLamp[]): BufferGeometry {
  if (lamps.length === 0) {
    return new BufferGeometry();
  }
  const drums = lamps.map(({ at, radius }) => drum(radius).translate(at.x, WALL_HEIGHT, at.z));
  const shape = mergeGeometries(drums);
  for (const one of drums) {
    one.dispose();
  }
  const { count } = shape.getAttribute("position");
  const colors = Array.from({ length: count }, () => LINEN.toArray()).flat();
  shape.setAttribute("color", new BufferAttribute(new Float32Array(colors), 3));
  shape.setAttribute("finish", new BufferAttribute(new Float32Array(count).fill(LAMPSHADE), 1));
  setLamps(
    shape,
    lamps.map(({ at, radius, strength }) => ({
      at: new Vector3(at.x, WALL_HEIGHT - HEIGHT / 2, at.z),
      radius: Math.hypot(radius, HEIGHT / 2),
      strength,
    })),
  );
  return setPatches(shape, patchesOfDrums(shape, lamps.length));
}

function drum(radius: number): BufferGeometry {
  const outline = [
    new Vector2(0, -HEIGHT),
    new Vector2(radius - ROUNDED, -HEIGHT),
    new Vector2(radius, ROUNDED - HEIGHT),
    new Vector2(radius, 0),
  ];
  return shadeEachFace(new LatheGeometry(outline, SIDES));
}

function patchesOfDrums(shape: BufferGeometry, drums: number): ReturnType<typeof patchOver>[] {
  const triangles = allTriangles(shape);
  const each = triangles.length / drums;
  return Array.from({ length: drums }, (_, index) => ({
    ...patchOver(DOWNWARDS, triangles.slice(index * each, (index + 1) * each)),
    isSolid: false,
  }));
}
