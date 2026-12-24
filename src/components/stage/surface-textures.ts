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

export type SurfaceTextures = { color: DataTexture; normal: DataTexture; tintFor: (plain: string) => Color };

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
  const { pixels, color, normal, average } = pictures;

  function createTexture(picture: SurfacePictures["color"], colorSpace: ColorSpace): DataTexture {
    const texture = new DataTexture(picture, pixels, pixels);
    texture.colorSpace = colorSpace;
    sampleSmoothly(texture);
    texture.repeat.setScalar(1 / meters);
    texture.needsUpdate = true;
    return texture;
  }

  return {
    color: createTexture(color, SRGBColorSpace),
    normal: createTexture(normal, NoColorSpace),
    tintFor: (plain) => {
      const wanted = new Color(plain);
      const [red, green, blue] = average;
      return new Color(wanted.r / red, wanted.g / green, wanted.b / blue);
    },
  };
}
