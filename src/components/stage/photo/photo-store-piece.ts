import { MathUtils, MeshStandardMaterial } from "three";
import type { BufferGeometry, Color, Object3D } from "three";

import { GLASS_LOOK } from "../glass-material.ts";
import { allTriangles, cornersOf } from "../indoor-light/patches.ts";
import { lampLight, SHADE_COLOR } from "../lamps.ts";
import { SHADE } from "../store-models/shades/model-shades.ts";
import { LIT_OPACITY } from "../store-models/store-glass-material.ts";
import { StoreGlass } from "../store-models/store-glass.ts";
import { ROUGHNESS } from "../store-models/store-model-material.ts";
import { StorePiece } from "../store-models/store-piece.ts";
import type { Part } from "./photo-furniture.ts";

type Look = Omit<Part, "geometry">;
type Looks = { unlit: Look; lit: Look };

export function splitStorePiece(thing: Object3D, exposure: number): Part[] | null {
  if (thing instanceof StorePiece) {
    return photoSolid(thing, exposure);
  }
  return thing instanceof StoreGlass ? photoGlass(thing, exposure) : null;
}

function photoSolid({ geometry, material: { map } }: StorePiece, exposure: number): Part[] {
  const solid = new MeshStandardMaterial({ map, roughness: ROUGHNESS });
  const glowing = new MeshStandardMaterial({ map, roughness: ROUGHNESS, emissiveMap: map });
  glowing.emissive.copy(shadeLight(exposure));
  return splitAtShade(geometry, {
    unlit: { material: solid, hidesLight: true },
    lit: { material: glowing, hidesLight: false },
  });
}

function photoGlass({ geometry }: StoreGlass, exposure: number): Part[] {
  const opacity = MathUtils.lerp(GLASS_LOOK.opacity, LIT_OPACITY, Math.min(1, lampLight.value));
  const glowing = new MeshStandardMaterial({ ...GLASS_LOOK, opacity, emissive: shadeLight(exposure) });
  return splitAtShade(geometry, {
    unlit: { material: new MeshStandardMaterial(GLASS_LOOK), hidesLight: false },
    lit: { material: glowing, hidesLight: false },
  });
}

function shadeLight(exposure: number): Color {
  return SHADE_COLOR.clone().multiplyScalar(lampLight.value / exposure);
}

function splitAtShade(geometry: BufferGeometry, { unlit, lit }: Looks): Part[] {
  const triangles = allTriangles(geometry).map((triangle) => cornersOf(geometry, triangle));
  const isInShade = (corners: number[]): boolean => shareInShade(geometry, corners) > 0.5;
  return [
    { kept: triangles.filter((corners) => !isInShade(corners)), look: unlit },
    { kept: triangles.filter((corners) => isInShade(corners)), look: lit },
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
