import { MathUtils, MeshBasicMaterial, MeshStandardMaterial } from "three";
import type { Material } from "three";

import { GroundMaterial } from "../ground-material.ts";

const SMOOTHEST = 0.1;

export function toPhotoMaterial(material: Material): MeshStandardMaterial | null {
  if (!material.colorWrite) {
    return null;
  }
  if (material instanceof MeshStandardMaterial) {
    return makeGlossy(new MeshStandardMaterial().copy(material), reflectionOf(material));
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

function reflectionOf({ defines }: MeshStandardMaterial): number {
  return Number(defines?.["REFLECTS"] ?? 0);
}

function makeGlossy(material: MeshStandardMaterial, reflects: number): MeshStandardMaterial {
  material.roughness = MathUtils.lerp(material.roughness, SMOOTHEST, reflects);
  return material;
}
