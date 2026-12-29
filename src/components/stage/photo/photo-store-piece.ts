import { MeshStandardMaterial } from "three";
import type { BufferGeometry } from "three";

import { allTriangles, cornersOf } from "../indoor-light/patches.ts";
import { lampLight, SHADE_COLOR } from "../lamps.ts";
import { SHADE } from "../store-models/shades/model-shades.ts";
import { ROUGHNESS } from "../store-models/store-model-material.ts";
import type { StorePiece } from "../store-models/store-piece.ts";
import type { Part } from "./photo-furniture.ts";

export function splitAtShade({ geometry, material }: StorePiece, exposure: number): Part[] {
  const { map } = material;
  const triangles = allTriangles(geometry).map((triangle) => cornersOf(geometry, triangle));
  const isInShade = (corners: number[]): boolean => shareInShade(geometry, corners) > 0.5;
  const solid = new MeshStandardMaterial({ map, roughness: ROUGHNESS });
  const glowing = new MeshStandardMaterial({ map, roughness: ROUGHNESS, emissiveMap: map });
  glowing.emissive.copy(SHADE_COLOR).multiplyScalar(lampLight.value / exposure);
  return [
    { kept: triangles.filter((corners) => !isInShade(corners)), look: { material: solid, hidesLight: true } },
    { kept: triangles.filter((corners) => isInShade(corners)), look: { material: glowing, hidesLight: false } },
  ]
    .filter(({ kept }) => kept.length > 0)
    .map(({ kept, look }) => ({
      ...look,
      geometry: geometry.clone().deleteAttribute(SHADE).setIndex(kept.flat()).toNonIndexed(),
    }));
}

function shareInShade(shape: BufferGeometry, corners: number[]): number {
  const shades = shape.getAttribute(SHADE);
  return corners.reduce((sum, corner) => sum + shades.getX(corner), 0) / corners.length;
}
