import { MathUtils, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial } from "three";
import type { Color, Material } from "three";

import { GLASS_LOOK, GlassMaterial } from "../glass-material.ts";
import { GroundMaterial } from "../ground-material.ts";
import type { PhotoLight } from "../ground-material.ts";
import { MeasuredMaterial } from "../indoor-light/measured-material.ts";
import { MirrorMaterial } from "../mirror-material.ts";
import { ShowerGlassMaterial } from "../showers/shower-glass-material.ts";
import { SurfaceMaterial } from "../surface-material.ts";

const SMOOTHEST = 0.1;

export function toPhotoMaterial(material: Material, light: PhotoLight): MeshStandardMaterial | null {
  if (!material.colorWrite) {
    return null;
  }
  if (material instanceof SurfaceMaterial) {
    return copySurface(material, light);
  }
  if (material instanceof GlassMaterial || material instanceof MirrorMaterial) {
    return copyPane(material, light);
  }
  if (material instanceof ShowerGlassMaterial) {
    return new MeshStandardMaterial(GLASS_LOOK);
  }
  if (material instanceof MeasuredMaterial) {
    return copyMeasured(material);
  }
  if (material instanceof MeshStandardMaterial) {
    return new MeshStandardMaterial().copy(material);
  }
  if (material instanceof GroundMaterial) {
    return new MeshPhysicalMaterial({ color: material.inPhotos(light), roughness: 1, specularIntensity: 0 });
  }
  return material instanceof MeshBasicMaterial ? copyFlat(material) : null;
}

export function letsSunThrough({ transparent, depthWrite }: Material): boolean {
  return transparent && !depthWrite;
}

function dimmed(color: Color, exposure: number): Color {
  return color.clone().multiplyScalar(1 / exposure);
}

function copyMeasured({ color, roughness, vertexColors }: MeasuredMaterial): MeshStandardMaterial {
  return new MeshStandardMaterial({ color, roughness, vertexColors });
}

function copyFlat({ color, map, transparent, opacity, side, vertexColors }: MeshBasicMaterial): MeshStandardMaterial {
  return new MeshStandardMaterial({ color, map, transparent, opacity, side, vertexColors, roughness: 1 });
}

function copyPane(material: GlassMaterial | MirrorMaterial, { exposure }: PhotoLight): MeshStandardMaterial {
  const { color, transparent, opacity, depthWrite, roughness } = material;
  return material instanceof MirrorMaterial
    ? new MeshStandardMaterial({ color, metalness: 1, roughness: 0 })
    : new MeshStandardMaterial({ color: dimmed(color, exposure), transparent, opacity, depthWrite, roughness });
}

function copySurface(
  {
    color,
    map,
    normalMap,
    roughnessMap,
    roughness,
    averageRoughness,
    side,
    vertexColors,
    reflects,
    isOutdoors,
  }: SurfaceMaterial,
  { exposure }: PhotoLight,
): MeshStandardMaterial {
  const polished = MathUtils.lerp(roughness, SMOOTHEST / averageRoughness, reflects);
  return new MeshStandardMaterial({
    color: isOutdoors ? dimmed(color, exposure) : color,
    map,
    normalMap,
    roughnessMap,
    side,
    vertexColors,
    roughness: polished,
  });
}
