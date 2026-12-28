import { MeshStandardMaterial } from "three";
import type { BufferGeometry } from "three";

import { allTriangles, cornersOf } from "../indoor-light/patches.ts";
import { lampLight, SHADE_COLOR } from "../lamps.ts";
import { ROUGHNESS } from "../store-models/store-model-material.ts";
import type { StorePiece } from "../store-models/store-piece.ts";
import type { Part } from "./photo-furniture.ts";

export function splitAtShade({ geometry, material, shade }: StorePiece, exposure: number): Part[] {
  const { map } = material;
  const triangles = allTriangles(geometry).map((triangle) => cornersOf(geometry, triangle));
  const isInShade = (corners: number[]): boolean => shade.y > 0 && averageHeight(geometry, corners) > shade.x;
  const solid = new MeshStandardMaterial({ map, roughness: ROUGHNESS });
  const glowing = new MeshStandardMaterial({ map, roughness: ROUGHNESS, emissiveMap: map });
  glowing.emissive.copy(SHADE_COLOR).multiplyScalar(lampLight.value / exposure);
  return [
    { kept: triangles.filter((corners) => !isInShade(corners)), look: { material: solid, hidesLight: true } },
    { kept: triangles.filter((corners) => isInShade(corners)), look: { material: glowing, hidesLight: false } },
  ]
    .filter(({ kept }) => kept.length > 0)
    .map(({ kept, look }) => ({ ...look, geometry: geometry.clone().setIndex(kept.flat()).toNonIndexed() }));
}

function averageHeight(shape: BufferGeometry, corners: number[]): number {
  const position = shape.getAttribute("position");
  return corners.reduce((sum, corner) => sum + position.getY(corner), 0) / corners.length;
}
