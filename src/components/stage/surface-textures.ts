import {
  Color,
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  NoColorSpace,
  RepeatWrapping,
  SRGBColorSpace,
} from "three";
import type { ColorSpace } from "three";

import type { SurfacePictures } from "../../lib/textures/paint-surface.ts";

export type SurfaceTextures = {
  color: DataTexture;
  normal: DataTexture;
  roughness: DataTexture;
  averageRoughness: number;
  tintFor: (plain: string) => Color;
};

export function createDot(red: number, green: number, blue: number): DataTexture {
  const texture = new DataTexture(new Uint8Array([red, green, blue, 255]), 1, 1);
  sampleSmoothly(texture);
  texture.needsUpdate = true;
  return texture;
}

function sampleSmoothly(texture: DataTexture): void {
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 8;
}

export function createSurfaceTextures(pictures: SurfacePictures, meters: number): SurfaceTextures {
  const { pixels, color, normal, average, roughness } = pictures;

  function finish(texture: DataTexture, colorSpace: ColorSpace): DataTexture {
    texture.colorSpace = colorSpace;
    sampleSmoothly(texture);
    texture.repeat.setScalar(1 / meters);
    texture.needsUpdate = true;
    return texture;
  }

  return {
    color: finish(new DataTexture(color, pixels, pixels), SRGBColorSpace),
    normal: finish(new DataTexture(normal, pixels, pixels), NoColorSpace),
    roughness: finish(new DataTexture(roughness.picture, roughness.pixels, roughness.pixels), NoColorSpace),
    averageRoughness: roughness.average,
    tintFor: (plain) => {
      const wanted = new Color(plain);
      const [red, green, blue] = average;
      return new Color(wanted.r / red, wanted.g / green, wanted.b / blue);
    },
  };
}
