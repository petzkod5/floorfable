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

import type { ReliefPictures } from "../../lib/textures/paint-relief.ts";
import type { SurfacePictures } from "../../lib/textures/paint-surface.ts";

export type ReliefTextures = { normal: DataTexture; roughness: DataTexture; averageRoughness: number };
export type SurfaceTextures = ReliefTextures & {
  color: DataTexture;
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

function finish(texture: DataTexture, meters: number, colorSpace: ColorSpace): DataTexture {
  texture.colorSpace = colorSpace;
  sampleSmoothly(texture);
  texture.repeat.setScalar(1 / meters);
  texture.needsUpdate = true;
  return texture;
}

export function createReliefTextures({ pixels, normal, roughness }: ReliefPictures, meters: number): ReliefTextures {
  const { picture, pixels: roughPixels, average } = roughness;
  return {
    normal: finish(new DataTexture(normal, pixels, pixels), meters, NoColorSpace),
    roughness: finish(new DataTexture(picture, roughPixels, roughPixels), meters, NoColorSpace),
    averageRoughness: average,
  };
}

export function createSurfaceTextures(pictures: SurfacePictures, meters: number): SurfaceTextures {
  const { pixels, color, average } = pictures;
  return {
    ...createReliefTextures(pictures, meters),
    color: finish(new DataTexture(color, pixels, pixels), meters, SRGBColorSpace),
    tintFor: (plain) => {
      const wanted = new Color(plain);
      const [red, green, blue] = average;
      return new Color(wanted.r / red, wanted.g / green, wanted.b / blue);
    },
  };
}
