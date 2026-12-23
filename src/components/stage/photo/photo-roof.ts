import { BackSide, Mesh, MeshStandardMaterial, PlaneGeometry } from "three";
import type { BufferGeometry, Color } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

import type { Slab } from "../../../lib/plan/roof.ts";
import { WALL_HEIGHT } from "../../../lib/plan/walls.ts";

const JUST_ABOVE_CEILINGS = WALL_HEIGHT + 0.002;
const JUST_BELOW_WALL_TOPS = WALL_HEIGHT - 0.002;

export function createClosedRoof(slabs: Slab[]): Mesh {
  return new Mesh(layFlat(slabs), new MeshStandardMaterial({ side: BackSide })).translateY(JUST_ABOVE_CEILINGS);
}

export function createOneWayRoof(slabs: Slab[], light: Color): Mesh {
  const material = new MeshStandardMaterial({ color: "#000000", roughness: 1, emissive: light, side: BackSide });
  return new Mesh(layFlat(slabs), material).translateY(JUST_BELOW_WALL_TOPS);
}

function layFlat(slabs: Slab[]): BufferGeometry {
  return mergeGeometries(
    slabs.map(({ x, z, width, depth }) =>
      new PlaneGeometry(width, depth).rotateX(-Math.PI / 2).translate(x + width / 2, 0, z + depth / 2),
    ),
  );
}
