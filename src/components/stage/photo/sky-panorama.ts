import {
  DataTexture,
  Fog,
  HalfFloatType,
  LinearFilter,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  RGBAFormat,
  Scene,
  WebGLRenderTarget,
} from "three";
import type { WebGLRenderer } from "three";

import { createSkyUniforms, SkyMaterial } from "../sky/sky-material.ts";
import type { Fade } from "./photo-ground.ts";

const WIDTH = 4096;
const HEIGHT = WIDTH / 2;
const BEYOND_THE_HOME = 1e5;

export function findSky(scene: Scene): SkyMaterial | null {
  let sky: SkyMaterial | null = null;
  scene.traverseVisible((thing) => {
    if (thing instanceof Mesh && thing.material instanceof SkyMaterial) {
      sky ??= thing.material;
    }
  });
  return sky;
}

export function findFade({ fog }: Scene, sky: SkyMaterial | null): Fade | null {
  if (!(fog instanceof Fog)) {
    return null;
  }
  if (fog.far < BEYOND_THE_HOME) {
    return { near: fog.near, far: fog.far };
  }
  return sky && { near: sky.fade.x, far: sky.fade.y };
}

export function drawPanorama(renderer: WebGLRenderer, sky: SkyMaterial): DataTexture {
  const material = new SkyMaterial(createSkyUniforms(), { defines: { PANORAMA: "1" }, depthWrite: false });
  material.uniforms = sky.uniforms;
  const sheet = new Mesh(new PlaneGeometry(2, 2, 128, 64), material);
  sheet.frustumCulled = false;
  try {
    const panorama = new DataTexture(readDrawing(renderer, sheet), WIDTH, HEIGHT, RGBAFormat, HalfFloatType);
    panorama.minFilter = LinearFilter;
    panorama.magFilter = LinearFilter;
    panorama.needsUpdate = true;
    return panorama;
  } finally {
    sheet.geometry.dispose();
    material.dispose();
  }
}

function readDrawing(renderer: WebGLRenderer, sheet: Mesh): Uint16Array<ArrayBuffer> {
  const target = new WebGLRenderTarget(WIDTH, HEIGHT, { type: HalfFloatType, depthBuffer: false });
  const numbers = new Uint16Array(WIDTH * HEIGHT * 4);
  const previous = renderer.getRenderTarget();
  try {
    renderer.setRenderTarget(target);
    renderer.render(new Scene().add(sheet), new OrthographicCamera());
    renderer.readRenderTargetPixels(target, 0, 0, WIDTH, HEIGHT, numbers);
  } finally {
    renderer.setRenderTarget(previous);
    target.dispose();
  }
  return numbers;
}
