import { MathUtils, MeshBasicMaterial, MeshStandardMaterial } from "three";
import type { Material } from "three";

import { GlassMaterial } from "../glass-material.ts";
import { GroundMaterial } from "../ground-material.ts";
import { MirrorMaterial } from "../mirror-material.ts";
import { SurfaceMaterial } from "../surface-material.ts";

const SMOOTHEST = 0.1;

export function toPhotoMaterial(material: Material): MeshStandardMaterial | null {
  if (!material.colorWrite) {
    return null;
  }
  if (material instanceof SurfaceMaterial) {
    return copySurface(material);
  }
  if (material instanceof GlassMaterial || material instanceof MirrorMaterial) {
    return copyPane(material);
  }
  if (material instanceof MeshStandardMaterial) {
    return new MeshStandardMaterial().copy(material);
  }
  if (material instanceof GroundMaterial) {
    return new MeshStandardMaterial({ color: material.inPhotos, roughness: 1 });
  }
  if (material instanceof MeshBasicMaterial) {
    const { color, map, transparent, opacity, side, vertexColors } = material;
    return new MeshStandardMaterial({ color, map, transparent, opacity, side, vertexColors, roughness: 1 });
  }
  return null;
}

export function letsSunThrough({ transparent, depthWrite }: Material): boolean {
  return transparent && !depthWrite;
}

function copyPane(material: GlassMaterial | MirrorMaterial): MeshStandardMaterial {
  const { color, transparent, opacity, depthWrite, roughness } = material;
  return material instanceof MirrorMaterial
    ? new MeshStandardMaterial({ color, metalness: 1, roughness: 0 })
    : new MeshStandardMaterial({ color, transparent, opacity, depthWrite, roughness });
}

function copySurface({
  color,
  map,
  normalMap,
  roughnessMap,
  roughness,
  averageRoughness,
  side,
  vertexColors,
  reflects,
}: SurfaceMaterial): MeshStandardMaterial {
  const polished = MathUtils.lerp(roughness, SMOOTHEST / averageRoughness, reflects);
  return new MeshStandardMaterial({
    color,
    map,
    normalMap,
    roughnessMap,
    side,
    vertexColors,
    roughness: polished,
  });
}
